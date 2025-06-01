// Firebase configuration
const firebaseConfig = {
  // Your Firebase config here
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// DOM Elements
const menuItemsGrid = document.getElementById('menuItemsGrid');
const categoryFilter = document.getElementById('categoryFilter');
const statusFilter = document.getElementById('statusFilter');
const sortFilter = document.getElementById('sortFilter');
const closeModalBtns = document.querySelectorAll('.close-modal');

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

// Load menu items
async function loadMenuItems() {
  try {
    const menuItemsRef = db.collection('menuItems');
    const snapshot = await menuItemsRef.get();
    
    if (snapshot.empty) {
      console.log('No menu items found in Firebase. Loading fallback data.');
      loadFallbackMenuItems();
      return;
    }

    const menuItems = [];
    snapshot.forEach(doc => {
      menuItems.push({ id: doc.id, ...doc.data() });
    });

    displayMenuItems(menuItems);
  } catch (error) {
    console.error('Error loading menu items:', error);
    loadFallbackMenuItems();
  }
}

// Load fallback menu items
function loadFallbackMenuItems() {
  const fallbackItems = [
    // Dishes
    {
      id: 'd1',
      name: 'Adobo',
      price: 150,
      category: 'dishes',
      status: 'available',
      stock: 50,
      description: 'Classic Filipino dish with chicken or pork marinated in vinegar and soy sauce',
      imageUrl: 'FinalAssets/Adobo.jpg'
    },
    {
      id: 'd2',
      name: 'Sinigang',
      price: 180,
      category: 'dishes',
      status: 'available',
      stock: 45,
      description: 'Filipino sour soup with pork, vegetables, and tamarind broth',
      imageUrl: 'FinalAssets/Sinigang.jpg'
    },
    {
      id: 'd3',
      name: 'Kare-Kare',
      price: 200,
      category: 'dishes',
      status: 'available',
      stock: 40,
      description: 'Filipino oxtail stew in peanut sauce with vegetables',
      imageUrl: 'FinalAssets/Kare-kare.jpg'
    },
    {
      id: 'd4',
      name: 'Lechon Kawali',
      price: 220,
      category: 'dishes',
      status: 'available',
      stock: 35,
      description: 'Crispy fried pork belly',
      imageUrl: 'FinalAssets/Lechon Kawali.jpg'
    },
    {
      id: 'd5',
      name: 'Pancit Canton',
      price: 150,
      category: 'dishes',
      status: 'available',
      stock: 55,
      description: 'Filipino stir-fried noodles with vegetables and meat',
      imageUrl: 'FinalAssets/Pancit Canton.jpg'
    },
    // Beverages
    {
      id: 'b1',
      name: 'Iced Tea',
      price: 50,
      category: 'beverages',
      status: 'available',
      stock: 100,
      description: 'Refreshing iced tea',
      imageUrl: 'FinalAssets/iced Tea.jpg'
    },
    {
      id: 'b2',
      name: 'Calamansi Juice',
      price: 60,
      category: 'beverages',
      status: 'available',
      stock: 80,
      description: 'Fresh calamansi juice',
      imageUrl: 'FinalAssets/Calamansi Juice.jpg'
    },
    {
      id: 'b3',
      name: "Sago't Gulaman",
      price: 70,
      category: 'beverages',
      status: 'available',
      stock: 75,
      description: 'Traditional Filipino drink with sago pearls and gulaman',
      imageUrl: "FinalAssets/Sago't Gulaman.jpg"
    },
    {
      id: 'b4',
      name: 'Buko Juice',
      price: 80,
      category: 'beverages',
      status: 'available',
      stock: 60,
      description: 'Fresh coconut juice',
      imageUrl: 'FinalAssets/Buko Juice.jpg'
    },
    {
      id: 'b5',
      name: 'Coffee',
      price: 90,
      category: 'beverages',
      status: 'available',
      stock: 90,
      description: 'Hot or iced coffee',
      imageUrl: 'FinalAssets/Coffee.jpg'
    },
    // Desserts
    {
      id: 'ds1',
      name: 'Leche Flan',
      price: 100,
      category: 'desserts',
      status: 'available',
      stock: 30,
      description: 'Filipino caramel custard',
      imageUrl: 'FinalAssets/Leche Flan.jpg'
    },
    {
      id: 'ds2',
      name: 'Halo-Halo',
      price: 120,
      category: 'desserts',
      status: 'available',
      stock: 25,
      description: 'Filipino shaved ice dessert with various toppings',
      imageUrl: 'FinalAssets/Halo-halo.jpg'
    },
    // Salads
    {
      id: 's1',
      name: 'Fruit Salad',
      price: 120,
      category: 'salads',
      status: 'available',
      stock: 20,
      description: 'Fresh fruit salad with cream',
      imageUrl: 'FinalAssets/Fruit Salad.jpg'
    },
    {
      id: 's2',
      name: 'Ensaladang Talong',
      price: 100,
      category: 'salads',
      status: 'available',
      stock: 25,
      description: 'Grilled eggplant salad',
      imageUrl: 'FinalAssets/Ensaladang Talong.jpg'
    },
    {
      id: 's3',
      name: 'Green Mango Salad',
      price: 110,
      category: 'salads',
      status: 'available',
      stock: 30,
      description: 'Fresh green mango salad',
      imageUrl: 'FinalAssets/Green Mango Salad.jpg'
    }
  ];

  displayMenuItems(fallbackItems);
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
}

// Create menu item card
function createMenuItemCard(item) {
  return `
    <div class="menu-item" data-id="${item.id}">
      <div class="menu-item-image">
        <img src="${item.imageUrl || 'path/to/default-image.jpg'}" alt="${item.name}">
        <div class="menu-item-status ${item.status}">
          ${item.status.charAt(0).toUpperCase() + item.status.slice(1)}
        </div>
      </div>
      <div class="menu-item-content">
        <div class="menu-item-header">
          <h4 class="menu-item-name">${item.name}</h4>
          <span class="menu-item-price">₱${item.price.toFixed(2)}</span>
        </div>
        <p class="menu-item-description">${item.description}</p>
        <div class="menu-item-footer">
          <span class="stock-level">Stock: ${item.stock}</span>
          <div class="menu-item-actions">
            <button class="action-btn edit" onclick="editMenuItem('${item.id}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete" onclick="deleteMenuItem('${item.id}')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Filter menu items
function filterMenuItems() {
  const category = categoryFilter.value;
  const status = statusFilter.value;
  const sort = sortFilter.value;

  const items = Array.from(menuItemsGrid.querySelectorAll('.menu-item'));
  
  items.forEach(item => {
    const itemCategory = item.dataset.category;
    const itemStatus = item.dataset.status;
    
    const categoryMatch = category === 'all' || itemCategory === category;
    const statusMatch = status === 'all' || itemStatus === status;
    
    item.style.display = categoryMatch && statusMatch ? 'block' : 'none';
  });

  // Sort items
  const categorySections = menuItemsGrid.querySelectorAll('.category-section');
  categorySections.forEach(section => {
    const items = Array.from(section.querySelectorAll('.menu-item'));
    items.sort((a, b) => {
      switch(sort) {
        case 'name-asc':
          return a.querySelector('.menu-item-name').textContent.localeCompare(b.querySelector('.menu-item-name').textContent);
        case 'name-desc':
          return b.querySelector('.menu-item-name').textContent.localeCompare(a.querySelector('.menu-item-name').textContent);
        case 'price-asc':
          return parseFloat(a.dataset.price) - parseFloat(b.dataset.price);
        case 'price-desc':
          return parseFloat(b.dataset.price) - parseFloat(a.dataset.price);
        case 'stock-asc':
          return parseInt(a.dataset.stock) - parseInt(b.dataset.stock);
        case 'stock-desc':
          return parseInt(b.dataset.stock) - parseInt(a.dataset.stock);
        default:
          return 0;
      }
    });
    
    const container = section.querySelector('.category-items');
    items.forEach(item => container.appendChild(item));
  });
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
  initializeFilters();
  initializeCollapsibleSections();
  loadMenuItems();
});

// Show notification
function showNotification(message, type = 'info') {
  // Implement notification system
  console.log(`${type}: ${message}`);
}

// Edit menu item
async function editMenuItem(id) {
  try {
    const doc = await db.collection('menuItems').doc(id).get();
    if (doc.exists) {
      const item = doc.data();
      // Populate form with item data
      itemForm.itemName.value = item.name;
      itemForm.itemCategory.value = item.category;
      itemForm.itemPrice.value = item.price;
      itemForm.itemStock.value = item.stock;
      itemForm.itemDescription.value = item.description;
      itemForm.itemStatus.value = item.status;
      
      itemModal.style.display = 'block';
      saveItemBtn.onclick = async () => {
        if (itemForm.checkValidity()) {
          const formData = new FormData(itemForm);
          const itemData = {
            name: formData.get('itemName'),
            category: formData.get('itemCategory'),
            price: parseFloat(formData.get('itemPrice')),
            stock: parseInt(formData.get('itemStock')),
            description: formData.get('itemDescription'),
            status: formData.get('itemStatus')
          };
          
          try {
            await db.collection('menuItems').doc(id).update(itemData);
            itemModal.style.display = 'none';
            loadMenuItems();
            showNotification('Menu item updated successfully', 'success');
          } catch (error) {
            console.error('Error updating menu item:', error);
            showNotification('Error updating menu item', 'error');
          }
        }
      };
    }
  } catch (error) {
    console.error('Error loading menu item:', error);
    showNotification('Error loading menu item', 'error');
  }
}

// Delete menu item
async function deleteMenuItem(id) {
  if (confirm('Are you sure you want to delete this menu item?')) {
    try {
      await db.collection('menuItems').doc(id).delete();
      loadMenuItems();
      showNotification('Menu item deleted successfully', 'success');
    } catch (error) {
      console.error('Error deleting menu item:', error);
      showNotification('Error deleting menu item', 'error');
    }
  }
}

// Initialize collapsible sections
function initializeCollapsibleSections() {
    const categoryHeaders = document.querySelectorAll('.category-header');
    
    categoryHeaders.forEach(header => {
        const expandBtn = header.querySelector('.expand-btn');
        const menuItems = header.nextElementSibling;
        
        expandBtn.addEventListener('click', () => {
            const isCollapsed = menuItems.classList.contains('collapsed');
            
            // Toggle collapsed state
            menuItems.classList.toggle('collapsed');
            expandBtn.classList.toggle('collapsed');
            
            // Update icon
            expandBtn.querySelector('i').className = isCollapsed ? 
                'fas fa-chevron-down' : 'fas fa-chevron-up';
        });
    });
}
