import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { collection, query, where, getDocs, orderBy, limit } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Check authentication state
onAuthStateChanged(auth, (user) => {
  if (user) {
    loadAdminData(user);
  } else {
    window.location.href = 'LandingPage.html';
  }
});

// Load admin data
async function loadAdminData(user) {
  try {
    await Promise.all([
      loadStatistics(),
      loadRecentActivity(),
      loadSystemStatus()
    ]);
  } catch (error) {
    console.error('Error loading admin data:', error);
  }
}

// Load statistics
async function loadStatistics() {
  try {
    const stats = {
      totalOrders: 0,
      activeUsers: 0,
      vendorStatus: 'Active',
      totalRevenue: 0
    };

    // Get total orders
    const ordersQuery = query(collection(db, 'orders'));
    const ordersSnapshot = await getDocs(ordersQuery);
    stats.totalOrders = ordersSnapshot.size;

    // Get active users
    const usersQuery = query(collection(db, 'students'), where('status', '==', 'active'));
    const usersSnapshot = await getDocs(usersQuery);
    stats.activeUsers = usersSnapshot.size;

    // Calculate total revenue
    let revenue = 0;
    ordersSnapshot.forEach(doc => {
      const order = doc.data();
      revenue += order.total || 0;
    });
    stats.totalRevenue = revenue;

    updateStatisticsUI(stats);
  } catch (error) {
    console.error('Error loading statistics:', error);
  }
}

// Update statistics UI
function updateStatisticsUI(data) {
  const statsElements = {
    totalOrders: document.querySelector('.stat-card:nth-child(1) .stat-value'),
    activeUsers: document.querySelector('.stat-card:nth-child(2) .stat-value'),
    vendorStatus: document.querySelector('.stat-card:nth-child(3) .stat-value'),
    totalRevenue: document.querySelector('.stat-card:nth-child(4) .stat-value')
  };

  if (statsElements.totalOrders) statsElements.totalOrders.textContent = data.totalOrders;
  if (statsElements.activeUsers) statsElements.activeUsers.textContent = data.activeUsers;
  if (statsElements.vendorStatus) statsElements.vendorStatus.textContent = data.vendorStatus;
  if (statsElements.totalRevenue) statsElements.totalRevenue.textContent = `₱${data.totalRevenue.toFixed(2)}`;
}

// Load recent activity
async function loadRecentActivity() {
  try {
    const activityList = document.querySelector('.activity-list');
    if (!activityList) return;

    // Get recent orders
    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(3)
    );
    const ordersSnapshot = await getDocs(ordersQuery);

    activityList.innerHTML = '';
    ordersSnapshot.forEach(doc => {
      const order = doc.data();
      const activityItem = createActivityItem({
        type: 'order',
        text: `New order from ${order.customerName || 'Customer'}`,
        time: order.createdAt
      });
      activityList.appendChild(activityItem);
    });
  } catch (error) {
    console.error('Error loading recent activity:', error);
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
    <button class="activity-action">View</button>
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
    case 'system':
      return 'fa-cog';
    default:
      return 'fa-info-circle';
  }
}

// Format timestamp
function formatTimestamp(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} minutes ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} hours ago`;
  return date.toLocaleDateString();
}

// Load system status
async function loadSystemStatus() {
  try {
    const statusData = {
      server: 'Operational',
      database: 'Operational',
      api: 'Operational',
      payment: 'Operational'
    };

    updateSystemStatusUI(statusData);
  } catch (error) {
    console.error('Error loading system status:', error);
  }
}

// Update system status UI
function updateSystemStatusUI(data) {
  const statusElements = document.querySelectorAll('.status-details span:last-child');
  statusElements.forEach(element => {
    element.textContent = 'Operational';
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
    default:
      console.log('Unknown action type:', type);
  }
}
