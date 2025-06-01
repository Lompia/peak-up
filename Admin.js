// Firebase configuration
const firebaseConfig = {
  // Your Firebase configuration here
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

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

// Check authentication state
auth.onAuthStateChanged((user) => {
  if (user) {
    // Check if user is admin
    if (!user.email.endsWith('@admin.com')) {
      window.location.href = 'login.html';
      return;
    }
    loadAdminData(user);
  } else {
    window.location.href = 'login.html';
  }
});

// Load admin data
function loadAdminData(user) {
  // Load admin profile
  document.querySelector('.admin-name').textContent = user.email.split('@')[0];
  
  // Load statistics
  loadStatistics();
  
  // Load recent activity
  loadRecentActivity();
  
  // Load system status
  loadSystemStatus();
}

// Load statistics
function loadStatistics() {
  db.collection('statistics').doc('overview').get()
    .then((doc) => {
      if (doc.exists) {
        const data = doc.data();
        updateStatisticsUI(data);
      }
    })
    .catch((error) => {
      console.error("Error loading statistics:", error);
    });
}

// Update statistics UI
function updateStatisticsUI(data) {
  // Update total orders
  document.querySelector('.stat-value:nth-child(1)').textContent = data.totalOrders || '0';
  
  // Update vendor status
  const vendorStatus = document.querySelector('.stat-value:nth-child(2)');
  vendorStatus.textContent = data.vendorStatus || 'Active';
  vendorStatus.style.color = data.vendorStatus === 'Active' ? 'var(--success-color)' : 'var(--danger-color)';
  
  // Update total users
  document.querySelector('.stat-value:nth-child(3)').textContent = data.totalUsers || '0';
  
  // Update total revenue
  document.querySelector('.stat-value:nth-child(4)').textContent = `$${data.totalRevenue || '0'}`;
}

// Load recent activity
function loadRecentActivity() {
  db.collection('activities')
    .orderBy('timestamp', 'desc')
    .limit(5)
    .get()
    .then((snapshot) => {
      const activityList = document.querySelector('.activity-list');
      activityList.innerHTML = '';
      
      snapshot.forEach((doc) => {
        const activity = doc.data();
        const activityItem = createActivityItem(activity);
        activityList.appendChild(activityItem);
      });
    })
    .catch((error) => {
      console.error("Error loading activities:", error);
    });
}

// Create activity item
function createActivityItem(activity) {
  const div = document.createElement('div');
  div.className = 'activity-item';
  
  const icon = getActivityIcon(activity.type);
  
  div.innerHTML = `
    <div class="activity-icon">
      <i class="fas ${icon}"></i>
    </div>
    <div class="activity-details">
      <div class="activity-text">${activity.description}</div>
      <div class="activity-time">${formatTimestamp(activity.timestamp)}</div>
    </div>
    ${activity.action ? `
      <button class="activity-action" onclick="handleActivityAction('${activity.type}', '${activity.id}')">
        ${activity.action}
      </button>
    ` : ''}
  `;
  
  return div;
}

// Get activity icon
function getActivityIcon(type) {
  const icons = {
    'order': 'fa-shopping-cart',
    'user': 'fa-user',
    'menu': 'fa-utensils',
    'system': 'fa-cog'
  };
  return icons[type] || 'fa-info-circle';
}

// Format timestamp
function formatTimestamp(timestamp) {
  if (!timestamp) return '';
  
  const date = timestamp.toDate();
  const now = new Date();
  const diff = now - date;
  
  // Less than 24 hours
  if (diff < 24 * 60 * 60 * 1000) {
    return date.toLocaleTimeString();
  }
  
  // Less than 7 days
  if (diff < 7 * 24 * 60 * 60 * 1000) {
    return date.toLocaleDateString();
  }
  
  // More than 7 days
  return date.toLocaleDateString();
}

// Load system status
function loadSystemStatus() {
  db.collection('systemStatus').doc('current').get()
    .then((doc) => {
      if (doc.exists) {
        const data = doc.data();
        updateSystemStatusUI(data);
      }
    })
    .catch((error) => {
      console.error("Error loading system status:", error);
    });
}

// Update system status UI
function updateSystemStatusUI(data) {
  const statusIndicator = document.querySelector('.status-indicator');
  statusIndicator.textContent = data.status;
  statusIndicator.className = `status-indicator ${data.status.toLowerCase()}`;
  
  // Update status items
  const statusItems = document.querySelectorAll('.status-item');
  statusItems.forEach((item) => {
    const type = item.getAttribute('data-type');
    const status = data[type] || 'offline';
    const dot = item.querySelector('.status-dot');
    dot.className = `status-dot ${status}`;
  });
}

// Handle activity action
function handleActivityAction(type, id) {
  switch (type) {
    case 'order':
      window.location.href = `AdminAllOrders.html?order=${id}`;
      break;
    case 'user':
      window.location.href = `AdminUsers.html?user=${id}`;
      break;
    case 'menu':
      window.location.href = `AdminMenu.html?item=${id}`;
      break;
  }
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