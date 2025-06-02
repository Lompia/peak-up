import { initializeAuthState, db, collection, query, where, onSnapshot, orderBy, getDocs, updateDoc, doc } from './AdminFirebaseConfig.js';

// Initialize auth state
initializeAuthState((user) => {
  // Load data when user is authenticated
  initializePage();
});

// DOM Elements
const menuItemsGrid = document.getElementById('menuItemsGrid');
const categoryFilter = document.getElementById('categoryFilter');
const statusFilter = document.getElementById('statusFilter');
const sortFilter = document.getElementById('sortFilter');
const closeModalBtns = document.querySelectorAll('.close-modal');
const menuSearch = document.getElementById('menuSearch');
const statsOverview = document.querySelector('.stats-overview');

// Menu Categories
const menuCategories = {
  dishes: {
    icon: 'fa-concierge-bell',
    title: 'Dishes'
  },
  beverages: {
    icon: 'fa-coffee',
    title: 'Beverages'
  },
  desserts: {
    icon: 'fa-ice-cream',
    title: 'Desserts'
  },
  salads: {
    icon: 'fa-bowl-food',
    title: 'Salads'
  }
};

// Initialize page
async function initializePage() {
  await Promise.all([
    loadStats(),
    loadMenuItems()
  ]);
  
  setupEventListeners();
}

// Load statistics
async function loadStats() {
  try {
    const stats = {
      totalItems: 0,
      activeItems: 0,
      outOfStock: 0,
      lowStock: 0
    };

    const menuSnapshot = await getDocs(collection(db, 'menu'));
    menuSnapshot.forEach(doc => {
      const itemData = doc.data();
      stats.totalItems++;
      
      if (itemData.status === 'available') {
        stats.activeItems++;
      }
      
      if (itemData.stock === 0) {
        stats.outOfStock++;
      } else if (itemData.stock <= itemData.lowStockThreshold) {
        stats.lowStock++;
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
        <i class="fas fa-utensils"></i>
      </div>
      <div class="stat-info">
        <h3>Total Items</h3>
        <div class="stat-value">${stats.totalItems}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-check-circle"></i>
      </div>
      <div class="stat-info">
        <h3>Active Items</h3>
        <div class="stat-value">${stats.activeItems}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-times-circle"></i>
      </div>
      <div class="stat-info">
        <h3>Out of Stock</h3>
        <div class="stat-value">${stats.outOfStock}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-exclamation-circle"></i>
      </div>
      <div class="stat-info">
        <h3>Low Stock</h3>
        <div class="stat-value">${stats.lowStock}</div>
      </div>
    </div>
  `;
}

// Load menu items
function loadMenuItems() {
  const menuQuery = query(
    collection(db, 'menu'),
    orderBy('createdAt', 'desc')
  );

  onSnapshot(menuQuery, (snapshot) => {
    const menuItems = [];
    snapshot.forEach(doc => {
      menuItems.push({ id: doc.id, ...doc.data() });
    });
    displayMenuItems(menuItems);
  });
}

// Display menu items
function displayMenuItems(items) {
  menuItemsGrid.innerHTML = '';

  // Group items by category
  const groupedItems = items.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {});

  // Create category sections
  Object.entries(menuCategories).forEach(([category, info]) => {
    const categoryItems = groupedItems[category] || [];
    
    const categorySection = document.createElement('div');
    categorySection.className = 'category-section';
    categorySection.innerHTML = `
      <div class="category-header">
        <h3><i class="fas ${info.icon}"></i> ${info.title}</h3>
      </div>
      <div class="category-items" id="${category}-items">
        ${categoryItems.map(item => createMenuItemCard(item)).join('')}
      </div>
    `;
    
    menuItemsGrid.appendChild(categorySection);
  });

  initializeCollapsibleSections();
}

// Create menu item card
function createMenuItemCard(item) {
  return `
    <div class="menu-item-card" data-id="${item.id}">
      <div class="menu-item-image">
        <img src="${item.imageUrl || 'https://via.placeholder.com/150'}" alt="${item.name}">
      </div>
      <div class="menu-item-info">
        <h4>${item.name}</h4>
        <p class="description">${item.description}</p>
        <div class="price">$${item.price.toFixed(2)}</div>
        <div class="stock ${item.stock === 0 ? 'out-of-stock' : item.stock <= item.lowStockThreshold ? 'low-stock' : ''}">
          Stock: ${item.stock}
        </div>
      </div>
      <div class="menu-item-actions">
        <button class="action-btn edit" onclick="editMenuItem('${item.id}')">
          <i class="fas fa-edit"></i> Edit
        </button>
        <button class="action-btn delete" onclick="deleteMenuItem('${item.id}')">
          <i class="fas fa-trash"></i> Delete
        </button>
      </div>
    </div>
  `;
}

// Filter menu items
function filterMenuItems() {
  const searchTerm = menuSearch.value.toLowerCase();
  const categoryValue = categoryFilter.value;
  const statusValue = statusFilter.value;
  const sortValue = sortFilter.value;

  const menuItems = document.querySelectorAll('.menu-item-card');
  
  menuItems.forEach(item => {
    const name = item.querySelector('h4').textContent.toLowerCase();
    const description = item.querySelector('.description').textContent.toLowerCase();
    const category = item.closest('.category-section').id.replace('-items', '');
    const stock = parseInt(item.querySelector('.stock').textContent.split(': ')[1]);
    
    const matchesSearch = name.includes(searchTerm) || description.includes(searchTerm);
    const matchesCategory = categoryValue === 'all' || category === categoryValue;
    const matchesStatus = statusValue === 'all' || 
      (statusValue === 'available' && stock > 0) ||
      (statusValue === 'out-of-stock' && stock === 0) ||
      (statusValue === 'low-stock' && stock > 0 && stock <= 10);
    
    item.style.display = matchesSearch && matchesCategory && matchesStatus ? 'block' : 'none';
  });

  // Sort items
  const categorySections = document.querySelectorAll('.category-section');
  categorySections.forEach(section => {
    const items = Array.from(section.querySelectorAll('.menu-item-card'));
    items.sort((a, b) => {
      const aValue = a.querySelector(sortValue === 'price' ? '.price' : 'h4').textContent;
      const bValue = b.querySelector(sortValue === 'price' ? '.price' : 'h4').textContent;
      
      if (sortValue === 'price') {
        return parseFloat(aValue.replace('$', '')) - parseFloat(bValue.replace('$', ''));
      }
      return aValue.localeCompare(bValue);
    });
    
    const container = section.querySelector('.category-items');
    items.forEach(item => container.appendChild(item));
  });
}

// Edit menu item
async function editMenuItem(itemId) {
  const item = document.querySelector(`.menu-item-card[data-id="${itemId}"]`);
  if (!item) return;

  const newPrice = prompt('Enter new price:', item.querySelector('.price').textContent.replace('$', ''));
  if (newPrice === null) return;

  const newStock = prompt('Enter new stock:', item.querySelector('.stock').textContent.split(': ')[1]);
  if (newStock === null) return;

  try {
    const itemRef = doc(db, 'menu', itemId);
    await updateDoc(itemRef, {
      price: parseFloat(newPrice),
      stock: parseInt(newStock),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error updating menu item:', error);
    alert('Failed to update menu item. Please try again.');
  }
}

// Delete menu item
async function deleteMenuItem(itemId) {
  if (!confirm('Are you sure you want to delete this menu item?')) {
    return;
  }

  try {
    const itemRef = doc(db, 'menu', itemId);
    await updateDoc(itemRef, {
      status: 'deleted',
      deletedAt: new Date()
    });
  } catch (error) {
    console.error('Error deleting menu item:', error);
    alert('Failed to delete menu item. Please try again.');
  }
}

// Initialize collapsible sections
function initializeCollapsibleSections() {
  const headers = document.querySelectorAll('.category-header');
  headers.forEach(header => {
    header.addEventListener('click', () => {
      const section = header.nextElementSibling;
      section.style.display = section.style.display === 'none' ? 'grid' : 'none';
      header.classList.toggle('collapsed');
    });
  });
}

// Setup event listeners
function setupEventListeners() {
  // Search and filter inputs
  menuSearch.addEventListener('input', filterMenuItems);
  categoryFilter.addEventListener('change', filterMenuItems);
  statusFilter.addEventListener('change', filterMenuItems);
  sortFilter.addEventListener('change', filterMenuItems);

  // Close modal buttons
  closeModalBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal');
      if (modal) {
        modal.style.display = 'none';
      }
    });
  });
}

// Initialize page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  initializePage();
});
