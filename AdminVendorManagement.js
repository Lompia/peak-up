// Import necessary modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc, collection, query, where, getDocs, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxX",
  authDomain: "peakup-xxxxx.firebaseapp.com",
  projectId: "peakup-xxxxx",
  storageBucket: "peakup-xxxxx.appspot.com",
  messagingSenderId: "xxxxxxxxxxxx",
  appId: "1:xxxxxxxxxxxx:web:xxxxxxxxxxxxxxxxxxxx"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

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

// Check authentication state
onAuthStateChanged(auth, (user) => {
  if (user) {
    // User is signed in
    loadVendorData();
    loadMenuItems();
    loadRecentActivity();
  } else {
    // User is signed out
    window.location.href = 'LandingPage.html';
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
