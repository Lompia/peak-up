// Import necessary modules
import { initializeAuthState, db, collection, query, where, onSnapshot, orderBy, getDocs, updateDoc, doc } from './AdminFirebaseConfig.js';
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// Initialize storage
const storage = getStorage();

// DOM Elements
const menuItemsGrid = document.getElementById('menuItemsGrid');
const categoryFilter = document.getElementById('categoryFilter');
const statusFilter = document.getElementById('statusFilter');
const searchMenu = document.getElementById('searchMenu');
const editVendorProfileBtn = document.getElementById('editVendorProfile');
const addMenuItemBtn = document.getElementById('addMenuItem');
const editOperatingHoursBtn = document.getElementById('editOperatingHours');
const vendorLogoUpload = document.getElementById('vendorLogoUpload');
const vendorLogo = document.getElementById('vendorLogo');
const editVendorLogo = document.getElementById('editVendorLogo');
const storeName = document.getElementById('storeName');
const viewAnalytics = document.getElementById('viewAnalytics');
const menuSearch = document.getElementById('menuSearch');
const addMenuItem = document.getElementById('addMenuItem');
const editOperatingHours = document.getElementById('editOperatingHours');
const vendorSearch = document.getElementById('vendorSearch');
const vendorsGrid = document.getElementById('vendorsGrid');
const approvalsList = document.querySelector('.approvals-list');
const vendorDetailsModal = document.getElementById('vendorDetailsModal');
const closeModal = document.querySelector('.close-modal');
const viewButtons = document.querySelectorAll('.view-btn');
const signoutModal = document.getElementById('signout-modal');
const sidebarSignout = document.getElementById('sidebar-signout');
const cancelSignout = document.getElementById('cancel-signout');
const confirmSignout = document.getElementById('confirm-signout');
const statsOverview = document.querySelector('.stats-overview');
const pendingApprovals = document.querySelector('.pending-approvals');
const filterSelects = document.querySelectorAll('.filter-select');

// State
let currentVendors = [];
let filteredVendors = [];
let currentUser = null;
let vendors = [];
let pendingVendors = [];

// Initialize auth state
initializeAuthState((user) => {
  if (user) {
    // User is signed in
    loadVendorData();
    loadMenuItems();
    loadRecentActivity();
  }
});

// Load vendor data
async function loadVendorData() {
  try {
    const vendorId = 'current-vendor-id'; // Replace with actual vendor ID
    const vendorDoc = await getDoc(doc(db, 'vendors', vendorId));
    
    if (vendorDoc.exists()) {
      const vendorData = vendorDoc.data();
      
      // Update vendor profile information
      document.getElementById('storeName').textContent = vendorData.storeName;
      document.getElementById('vendorEmail').textContent = vendorData.email;
      document.getElementById('operatingHours').textContent = vendorData.operatingHours;
      
      // Update vendor logo if exists
      if (vendorData.logoUrl) {
        vendorLogo.src = vendorData.logoUrl;
      }
      
      // Update status badge
      const statusBadge = document.querySelector('.status-badge');
      statusBadge.textContent = vendorData.status;
      statusBadge.className = `status-badge ${vendorData.status.toLowerCase()}`;
    }
  } catch (error) {
    console.error('Error loading vendor data:', error);
    showNotification('Error loading vendor data', 'error');
  }
}

// Load menu items
async function loadMenuItems(filters = {}) {
  try {
    const menuItemsRef = collection(db, 'menuItems');
    let q = query(menuItemsRef, where('vendorId', '==', 'current-vendor-id'));
    
    // Apply filters
    if (filters.category && filters.category !== 'all') {
      q = query(q, where('category', '==', filters.category));
    }
    if (filters.status && filters.status !== 'all') {
      q = query(q, where('status', '==', filters.status));
    }
    
    const querySnapshot = await getDocs(q);
    menuItemsGrid.innerHTML = '';
    
    querySnapshot.forEach((doc) => {
      const item = doc.data();
      const menuItemElement = createMenuItemElement(doc.id, item);
      menuItemsGrid.appendChild(menuItemElement);
    });
  } catch (error) {
    console.error('Error loading menu items:', error);
    showNotification('Error loading menu items', 'error');
  }
}

// Create menu item element
function createMenuItemElement(id, item) {
  const div = document.createElement('div');
  div.className = 'menu-item';
  div.innerHTML = `
    <div class="menu-item-image">
      <img src="${item.imageUrl || 'placeholder-image.jpg'}" alt="${item.name}">
      <div class="menu-item-status ${item.status.toLowerCase()}">${item.status}</div>
    </div>
    <div class="menu-item-details">
      <h3>${item.name}</h3>
      <p class="menu-item-description">${item.description}</p>
      <div class="menu-item-meta">
        <span class="menu-item-price">₱${item.price.toFixed(2)}</span>
        <span class="menu-item-category">${item.category}</span>
      </div>
    </div>
    <div class="menu-item-actions">
      <button class="edit-item" data-id="${id}">
        <i class="fas fa-edit"></i>
      </button>
      <button class="toggle-status" data-id="${id}" data-status="${item.status}">
        <i class="fas fa-${item.status === 'Available' ? 'times' : 'check'}"></i>
      </button>
    </div>
  `;
  return div;
}

// Load recent activity
async function loadRecentActivity() {
  try {
    const activityRef = collection(db, 'vendorActivity');
    const q = query(
      activityRef,
      where('vendorId', '==', 'current-vendor-id'),
      orderBy('timestamp', 'desc'),
      limit(5)
    );
    
    const querySnapshot = await getDocs(q);
    const activityList = document.querySelector('.activity-list');
    activityList.innerHTML = '';
    
    querySnapshot.forEach((doc) => {
      const activity = doc.data();
      const activityElement = createActivityElement(activity);
      activityList.appendChild(activityElement);
    });
  } catch (error) {
    console.error('Error loading recent activity:', error);
    showNotification('Error loading recent activity', 'error');
  }
}

// Create activity element
function createActivityElement(activity) {
  const div = document.createElement('div');
  div.className = 'activity-item';
  div.innerHTML = `
    <div class="activity-icon">
      <i class="fas fa-${getActivityIcon(activity.type)}"></i>
    </div>
    <div class="activity-details">
      <p class="activity-text">${activity.description}</p>
      <p class="activity-time">${formatTimestamp(activity.timestamp)}</p>
    </div>
    <button class="activity-action">View</button>
  `;
  return div;
}

// Helper function to get activity icon
function getActivityIcon(type) {
  const icons = {
    'menu_update': 'edit',
    'hours_update': 'clock',
    'profile_update': 'image',
    'status_change': 'toggle-on',
    'order_received': 'shopping-cart'
  };
  return icons[type] || 'info-circle';
}

// Helper function to format timestamp
function formatTimestamp(timestamp) {
  const date = timestamp.toDate();
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} minutes ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} hours ago`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)} days ago`;
  return date.toLocaleDateString();
}

// Event Listeners
categoryFilter.addEventListener('change', () => {
  loadMenuItems({
    category: categoryFilter.value,
    status: statusFilter.value
  });
});

statusFilter.addEventListener('change', () => {
  loadMenuItems({
    category: categoryFilter.value,
    status: statusFilter.value
  });
});

searchMenu.addEventListener('input', debounce(() => {
  // Implement search functionality
}, 300));

editVendorProfileBtn.addEventListener('click', () => {
  // Implement edit profile functionality
});

addMenuItemBtn.addEventListener('click', () => {
  // Implement add menu item functionality
});

editOperatingHoursBtn.addEventListener('click', () => {
  // Implement edit operating hours functionality
});

vendorLogoUpload.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (file) {
    try {
      const storageRef = ref(storage, `vendor-logos/${auth.currentUser.uid}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      
      // Update vendor document with new logo URL
      await updateDoc(doc(db, 'vendors', 'current-vendor-id'), {
        logoUrl: downloadURL
      });
      
      // Update UI
      vendorLogo.src = downloadURL;
      showNotification('Logo updated successfully', 'success');
    } catch (error) {
      console.error('Error uploading logo:', error);
      showNotification('Error uploading logo', 'error');
    }
  }
});

// Helper function for debouncing
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Show notification
function showNotification(message, type = 'info') {
  // Implement notification system
  console.log(`${type.toUpperCase()}: ${message}`);
}

// Sign out functionality
document.getElementById('sidebar-signout').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('signout-modal').style.display = 'block';
});

document.getElementById('cancel-signout').addEventListener('click', () => {
  document.getElementById('signout-modal').style.display = 'none';
});

document.getElementById('confirm-signout').addEventListener('click', async () => {
  try {
    await signOut(auth);
    window.location.href = 'AdminLogin.html';
  } catch (error) {
    console.error('Error signing out:', error);
    showNotification('Error signing out', 'error');
  }
});

// Sample menu items data (replace with actual data from backend)
const menuItems = [
  {
    id: 1,
    name: 'Chicken Adobo',
    category: 'main',
    price: 85,
    status: 'available',
    image: 'https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4'
  },
  {
    id: 2,
    name: 'Pork Sinigang',
    category: 'main',
    price: 90,
    status: 'available',
    image: 'https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4'
  },
  {
    id: 3,
    name: 'Halo-halo',
    category: 'desserts',
    price: 65,
    status: 'available',
    image: 'https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4'
  }
];

// Initialize the page
function init() {
  loadMenuItems();
  setupEventListeners();
}

// Load menu items into the grid
function loadMenuItems(filteredItems = menuItems) {
  menuItemsGrid.innerHTML = '';
  
  filteredItems.forEach(item => {
    const menuItemCard = createMenuItemCard(item);
    menuItemsGrid.appendChild(menuItemCard);
  });
}

// Create a menu item card element
function createMenuItemCard(item) {
  const card = document.createElement('div');
  card.className = 'menu-item-card';
  card.innerHTML = `
    <div class="menu-item-image">
      <img src="${item.image}" alt="${item.name}">
      <button class="edit-image-btn" data-id="${item.id}">
        <i class="fas fa-camera"></i>
      </button>
    </div>
    <div class="menu-item-details">
      <h3>${item.name}</h3>
      <p class="menu-item-category">${item.category}</p>
      <p class="menu-item-price">₱${item.price}</p>
      <div class="menu-item-status ${item.status}">
        ${item.status === 'available' ? 'Available' : 'Unavailable'}
      </div>
    </div>
    <div class="menu-item-actions">
      <button class="edit-item-btn" data-id="${item.id}">
        <i class="fas fa-edit"></i>
      </button>
      <button class="delete-item-btn" data-id="${item.id}">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `;
  
  return card;
}

// Setup event listeners
function setupEventListeners() {
  // Vendor logo edit
  editVendorLogo.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          vendorLogo.src = e.target.result;
          // TODO: Upload image to server
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  });

  // Edit vendor profile
  editVendorProfile.addEventListener('click', () => {
    // TODO: Show edit profile modal
    console.log('Edit profile clicked');
  });

  // Menu search
  menuSearch.addEventListener('input', filterMenuItems);

  // Category filter
  categoryFilter.addEventListener('change', filterMenuItems);

  // Status filter
  statusFilter.addEventListener('change', filterMenuItems);

  // Add menu item
  addMenuItem.addEventListener('click', () => {
    // TODO: Show add menu item modal
    console.log('Add menu item clicked');
  });

  // Edit operating hours
  editOperatingHours.addEventListener('click', () => {
    // TODO: Show edit operating hours modal
    console.log('Edit operating hours clicked');
  });

  // Menu item actions (using event delegation)
  menuItemsGrid.addEventListener('click', (e) => {
    const target = e.target;
    
    if (target.closest('.edit-image-btn')) {
      const itemId = target.closest('.edit-image-btn').dataset.id;
      handleEditMenuItemImage(itemId);
    }
    
    if (target.closest('.edit-item-btn')) {
      const itemId = target.closest('.edit-item-btn').dataset.id;
      handleEditMenuItem(itemId);
    }
    
    if (target.closest('.delete-item-btn')) {
      const itemId = target.closest('.delete-item-btn').dataset.id;
      handleDeleteMenuItem(itemId);
    }
  });
}

// Filter menu items based on search and filters
function filterMenuItems() {
  const searchTerm = menuSearch.value.toLowerCase();
  const categoryValue = categoryFilter.value;
  const statusValue = statusFilter.value;
  
  const filteredItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm);
    const matchesCategory = categoryValue === 'all' || item.category === categoryValue;
    const matchesStatus = statusValue === 'all' || item.status === statusValue;
    
    return matchesSearch && matchesCategory && matchesStatus;
  });
  
  loadMenuItems(filteredItems);
}

// Handle edit menu item image
function handleEditMenuItemImage(itemId) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const item = menuItems.find(item => item.id === parseInt(itemId));
        if (item) {
          item.image = e.target.result;
          loadMenuItems();
          // TODO: Upload image to server
        }
      };
      reader.readAsDataURL(file);
    }
  };
  input.click();
}

// Handle edit menu item
function handleEditMenuItem(itemId) {
  // TODO: Show edit menu item modal
  console.log('Edit menu item:', itemId);
}

// Handle delete menu item
function handleDeleteMenuItem(itemId) {
  if (confirm('Are you sure you want to delete this menu item?')) {
    const index = menuItems.findIndex(item => item.id === parseInt(itemId));
    if (index !== -1) {
      menuItems.splice(index, 1);
      loadMenuItems();
      // TODO: Delete item from server
    }
  }
}

// Initialize the page when DOM is loaded
document.addEventListener('DOMContentLoaded', init);

// Initialize auth state
initializeAuthState((user) => {
  // Load data when user is authenticated
  initializePage();
});

// Initialize page
async function initializePage() {
  await Promise.all([
    loadStats(),
    loadVendors(),
    loadPendingApprovals()
  ]);
  
  setupEventListeners();
}

// Load statistics
async function loadStats() {
  try {
    const stats = {
      totalVendors: 0,
      activeVendors: 0,
      pendingApprovals: 0,
      newVendors: 0
    };

    const vendorsSnapshot = await getDocs(collection(db, 'vendors'));
    vendorsSnapshot.forEach(doc => {
      const vendorData = doc.data();
      stats.totalVendors++;
      
      if (vendorData.status === 'active') {
        stats.activeVendors++;
      }
      
      if (vendorData.status === 'pending') {
        stats.pendingApprovals++;
      }
      
      // Check if vendor was created in the last 7 days
      const createdAt = vendorData.createdAt?.toDate();
      if (createdAt && (new Date() - createdAt) < 7 * 24 * 60 * 60 * 1000) {
        stats.newVendors++;
      }
    });

    updateStatsDisplay(stats);
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Update stats display
function updateStatsDisplay(stats) {
  statsOverview.innerHTML = `
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-store"></i>
      </div>
      <div class="stat-info">
        <h3>Total Vendors</h3>
        <div class="stat-value">${stats.totalVendors}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-store-alt"></i>
      </div>
      <div class="stat-info">
        <h3>Active Vendors</h3>
        <div class="stat-value">${stats.activeVendors}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-clock"></i>
      </div>
      <div class="stat-info">
        <h3>Pending Approvals</h3>
        <div class="stat-value">${stats.pendingApprovals}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-plus-circle"></i>
      </div>
      <div class="stat-info">
        <h3>New Vendors (7d)</h3>
        <div class="stat-value">${stats.newVendors}</div>
      </div>
    </div>
  `;
}

// Load vendors
function loadVendors() {
  const vendorsQuery = query(
    collection(db, 'vendors'),
    orderBy('createdAt', 'desc')
  );

  onSnapshot(vendorsQuery, (snapshot) => {
    vendors = [];
    snapshot.forEach(doc => {
      vendors.push({ id: doc.id, ...doc.data() });
    });
    renderVendors();
  });
}

// Load pending approvals
function loadPendingApprovals() {
  const pendingQuery = query(
    collection(db, 'vendors'),
    where('status', '==', 'pending')
  );
  
  onSnapshot(pendingQuery, (snapshot) => {
    pendingVendors = [];
    snapshot.forEach(doc => {
      pendingVendors.push({ id: doc.id, ...doc.data() });
    });
    renderPendingApprovals();
  });
}

// Render vendors
function renderVendors() {
  const filteredVendors = filterVendors();
  
  vendorsGrid.innerHTML = filteredVendors.map(vendor => `
    <div class="vendor-card">
      <div class="vendor-header">
        <img src="${vendor.photoURL || 'https://via.placeholder.com/60'}" alt="${vendor.name}" class="vendor-avatar">
        <div class="vendor-info">
          <h4>${vendor.name}</h4>
          <p>${vendor.email}</p>
          <span class="vendor-status status-${vendor.status}">${vendor.status}</span>
        </div>
      </div>
      <div class="vendor-actions">
        <button class="action-btn primary" onclick="viewVendor('${vendor.id}')">
          <i class="fas fa-eye"></i> View
        </button>
        <button class="action-btn secondary" onclick="editVendor('${vendor.id}')">
          <i class="fas fa-edit"></i> Edit
        </button>
        <button class="action-btn danger" onclick="deleteVendor('${vendor.id}')">
          <i class="fas fa-trash"></i> Delete
        </button>
      </div>
    </div>
  `).join('');
}

// Render pending approvals
function renderPendingApprovals() {
  if (pendingVendors.length === 0) {
    pendingApprovals.innerHTML = `
      <div class="section-header">
        <h2>Pending Approvals</h2>
        <span class="badge">0</span>
      </div>
      <div class="empty-state">
        <i class="fas fa-check-circle"></i>
        <h3>No Pending Approvals</h3>
        <p>All vendor registrations have been processed.</p>
      </div>
    `;
    return;
  }

  pendingApprovals.innerHTML = `
    <div class="section-header">
      <h2>Pending Approvals</h2>
      <span class="badge">${pendingVendors.length}</span>
    </div>
    <div class="approvals-list">
      ${pendingVendors.map(vendor => `
        <div class="approval-item">
          <div class="approval-vendor-info">
            <img src="${vendor.photoURL || 'https://via.placeholder.com/48'}" alt="${vendor.name}" class="vendor-avatar">
            <div class="vendor-details">
              <h3>${vendor.name}</h3>
              <p class="vendor-email">${vendor.email}</p>
            </div>
          </div>
          <div class="approval-actions">
            <button class="action-btn approve" onclick="approveVendor('${vendor.id}')">
              <i class="fas fa-check"></i> Approve
            </button>
            <button class="action-btn reject" onclick="rejectVendor('${vendor.id}')">
              <i class="fas fa-times"></i> Reject
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// Filter vendors
function filterVendors() {
  const searchTerm = vendorSearch.value.toLowerCase();
  const statusFilterValue = statusFilter.value;

  return vendors.filter(vendor => {
    const matchesSearch = vendor.name.toLowerCase().includes(searchTerm) ||
                         vendor.email.toLowerCase().includes(searchTerm);
    const matchesStatus = statusFilterValue === 'all' || vendor.status === statusFilterValue;

    return matchesSearch && matchesStatus;
  });
}

// Approve vendor
async function approveVendor(vendorId) {
  try {
    const vendorRef = doc(db, 'vendors', vendorId);
    await updateDoc(vendorRef, {
      status: 'active',
      approvedAt: new Date()
    });
  } catch (error) {
    console.error('Error approving vendor:', error);
    alert('Failed to approve vendor. Please try again.');
  }
}

// Reject vendor
async function rejectVendor(vendorId) {
  try {
    const vendorRef = doc(db, 'vendors', vendorId);
    await updateDoc(vendorRef, {
      status: 'rejected',
      rejectedAt: new Date()
    });
  } catch (error) {
    console.error('Error rejecting vendor:', error);
    alert('Failed to reject vendor. Please try again.');
  }
}

// Delete vendor
async function deleteVendor(vendorId) {
  if (!confirm('Are you sure you want to delete this vendor?')) {
    return;
  }

  try {
    const vendorRef = doc(db, 'vendors', vendorId);
    await updateDoc(vendorRef, {
      status: 'deleted',
      deletedAt: new Date()
    });
  } catch (error) {
    console.error('Error deleting vendor:', error);
    alert('Failed to delete vendor. Please try again.');
  }
}

// View vendor details
function viewVendor(vendorId) {
  const vendor = vendors.find(v => v.id === vendorId);
  if (!vendor) return;

  vendorDetailsModal.innerHTML = `
    <div class="modal-content">
      <span class="close-modal">&times;</span>
      <h2>Vendor Details</h2>
      <div class="vendor-details-grid">
        <div class="detail-item">
          <label>Name:</label>
          <span>${vendor.name}</span>
        </div>
        <div class="detail-item">
          <label>Email:</label>
          <span>${vendor.email}</span>
        </div>
        <div class="detail-item">
          <label>Status:</label>
          <span class="status-${vendor.status}">${vendor.status}</span>
        </div>
        <div class="detail-item">
          <label>Joined:</label>
          <span>${formatDate(vendor.createdAt)}</span>
        </div>
        <div class="detail-item">
          <label>Last Login:</label>
          <span>${formatDate(vendor.lastLogin)}</span>
        </div>
      </div>
    </div>
  `;

  vendorDetailsModal.style.display = 'flex';
}

// Format date
function formatDate(timestamp) {
  if (!timestamp) return 'Never';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleString();
}
