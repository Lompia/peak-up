// Global variables for Firebase
let auth, db;

// Initialize Firebase when the document is ready
document.addEventListener('DOMContentLoaded', function() {
  // Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
    authDomain: "login-3350f.firebaseapp.com",
    projectId: "login-3350f",
    storageBucket: "login-3350f.firebasestorage.app",
    messagingSenderId: "39316395839",
    appId: "1:39316395839:web:d685f27adbe81961d1658a"
  };

  // Initialize Firebase - check if Firebase is available
  if (typeof firebase !== 'undefined') {
    // Initialize Firebase
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    
    // Get Firebase services
    auth = firebase.auth();
    db = firebase.firestore();
    
    console.log('Firebase initialized successfully');
    
    // Initialize the menu functionality
    initializeMenu();
    
    // Also check for user authentication
    auth.onAuthStateChanged(function(user) {
      if (user) {
        console.log('User is logged in:', user.uid);
        // Get user details from Firestore
        checkUserType(user.uid);
      } else {
        console.log('No user is logged in');
        hideVendorOptions();
      }
    });
  } else {
    console.error('Firebase SDK not loaded. Make sure to include the Firebase scripts.');
  }
});


// Cart state
let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
let isCartOpen = false;

// Add user type check
let isVendor = false; // Set to false for customer view, true for vendor view

// Function to initialize menu functionality
function initializeMenu() {
  console.log('Initializing menu functionality');
  
  // Get DOM elements
  const hamburger = document.getElementById('hamburger');
  const cartIcon = document.getElementById('cart-icon');
  const cartCount = document.getElementById('cart-count');
  const cartPanel = document.getElementById('cart-panel');
  const closeCart = document.getElementById('close-cart');
  const cartItemsContainer = document.getElementById('cart-items');
  const cartTotalPrice = document.getElementById('cart-total-price');
  const checkoutBtn = document.getElementById('checkout-btn');
  const categoryToggles = document.querySelectorAll('.category-header h2');
  const expandButtons = document.querySelectorAll('.expand-btn');
  
  // Apply direct event handlers to the hamburger menu
  if (hamburger) {
    hamburger.onclick = function() {
      console.log('Hamburger clicked');
      document.body.classList.toggle('drawer-open');
    };
    hamburger.style.cursor = 'pointer';
  }
  
  // Apply direct event handler to the cart icon
  if (cartIcon) {
    cartIcon.onclick = function() {
      console.log('Cart icon clicked');
      isCartOpen = !isCartOpen;
      
      // Check which cart element we're working with
      if (cartPanel) {
        cartPanel.classList.toggle('active', isCartOpen);
      } else {
        const cartModal = document.getElementById('cart-modal');
        if (cartModal) {
          cartModal.classList.toggle('active', isCartOpen);
        }
      }
      
      // Update cart display when opening
      if (isCartOpen) {
        updateCartDisplay();
      }
    };
    cartIcon.style.cursor = 'pointer';
  }
  
  // Apply direct event handler to the close cart button
  if (closeCart) {
    closeCart.onclick = function() {
      console.log('Close cart clicked');
      isCartOpen = false;
      
      // Check which cart element we're working with
      if (cartPanel) {
        cartPanel.classList.remove('active');
      } else {
        const cartModal = document.getElementById('cart-modal');
        if (cartModal) {
          cartModal.classList.remove('active');
        }
      }
    };
    closeCart.style.cursor = 'pointer';
  }
  
  // Apply direct event handler to checkout button
  if (checkoutBtn) {
    checkoutBtn.onclick = function() {
      console.log('Checkout button clicked');
      handleCheckout();
    };
  }
  
  // Add event listeners to category toggles
  categoryToggles.forEach(toggle => {
    toggle.style.cursor = 'pointer';
    toggle.onclick = function() {
      const categoryId = this.id.split('-')[0];
      toggleCategory(categoryId);
    };
  });
  
  // Add event listeners to expand buttons
  expandButtons.forEach(button => {
    button.style.cursor = 'pointer';
    button.onclick = function() {
      const categoryHeader = this.closest('.category-header');
      const categoryId = categoryHeader.querySelector('h2').id.split('-')[0];
      toggleCategory(categoryId);
    };
  });
  
  // Fetch menu items from Firestore or use samples if empty
  fetchMenuItems();
  
  // Initialize drag scrolling for menu items
  initializeDragScroll();
  
  // Update cart display initially
  updateCartDisplay();
  
  console.log('Menu initialization complete');
}

// DOM Elements
const hamburger = document.getElementById('hamburger');
const cartIcon = document.getElementById('cart-icon');
const cartCount = document.getElementById('cart-count');
const cartModal = document.getElementById('cart-modal');
const closeCart = document.getElementById('close-cart');
const cartItemsContainer = document.getElementById('cart-items');
const cartTotalPrice = document.getElementById('cart-total-price');
const checkoutBtn = document.getElementById('checkout-btn');
const categoryToggles = document.querySelectorAll('.category-header h2');
const expandButtons = document.querySelectorAll('.expand-btn');

// Handle clicks outside cart
document.addEventListener('click', (e) => {
  if (isCartOpen && 
      !cartModal.contains(e.target) && 
      !cartIcon.contains(e.target)) {
    toggleCart();
  }
});

// Prevent cart modal clicks from closing
cartModal.addEventListener('click', (e) => {
  e.stopPropagation();
});

// Item Details Modal Elements
const itemDetailsModal = document.getElementById('item-details-modal');
const closeItemDetails = document.getElementById('close-item-details');
const modalItemImage = document.getElementById('modal-item-image');
const modalItemName = document.getElementById('modal-item-name');
const modalItemPrice = document.getElementById('modal-item-price');
const modalItemDescription = document.getElementById('modal-item-description');
const itemQuantityInput = document.getElementById('item-quantity');
const decreaseQuantity = document.getElementById('decrease-quantity');
const increaseQuantity = document.getElementById('increase-quantity');
const cancelAddToCart = document.getElementById('cancel-add-to-cart');
const confirmAddToCart = document.getElementById('confirm-add-to-cart');

let currentItem = null;

// Menu item descriptions
const itemDescriptions = {
  'd1': 'A classic Filipino dish of meat marinated in vinegar, soy sauce, and garlic, then slowly cooked until tender. Served with steamed rice.',
  'd2': 'A sour and savory Filipino soup made with tamarind, various vegetables, and your choice of meat or seafood.',
  'd3': 'A rich and creamy Filipino stew made with oxtail and vegetables in a peanut sauce. Served with shrimp paste on the side.',
  'd4': 'Crispy deep-fried pork belly slices served with a special dipping sauce.',
  'd5': 'Stir-fried noodles with vegetables, meat, and seafood in a savory sauce.',
  'b1': 'Refreshing sweetened tea served over ice, perfect for hot days.',
  'b2': 'Fresh calamansi juice sweetened to perfection, a Filipino citrus favorite.',
  'b3': 'A refreshing mix of sweetened gelatin, sago pearls, and brown sugar syrup.',
  'b4': 'Fresh young coconut water with tender coconut meat.',
  'b5': 'Freshly brewed coffee using locally sourced beans.',
  'ds1': 'A smooth and creamy Filipino caramel custard made with egg yolks and milk.',
  'ds2': 'A popular Filipino dessert with shaved ice, sweet beans, fruits, and ice cream.',
  'ds3': 'Sweet and sticky Filipino rice cake made with glutinous rice and coconut milk.',
  'ds4': 'Traditional Filipino rice cake cooked in banana leaves, topped with salted egg and cheese.',
  'ds5': 'Steamed Filipino rice cakes, soft and fluffy with a slightly sweet taste.',
  's1': 'A sweet and creamy mix of fresh tropical fruits in cream.',
  's2': 'Grilled eggplant salad with tomatoes, onions, and vinegar dressing.',
  's3': 'Tangy green mango strips with shrimp paste dressing.',
  's4': 'Fresh cucumber slices with tomatoes and onions in vinegar dressing.',
  's5': 'Creamy macaroni salad with vegetables, chicken, and pineapple.'
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  // Check authentication state
  onAuthStateChanged(auth, (user) => {
    if (user) {
      console.log('User is logged in:', user.uid);
      // Fetch user details to determine if vendor or customer
      checkUserType(user.uid);
    } else {
      console.log('No user is logged in');
      // Default to customer view for non-logged in users
      hideVendorOptions();
    }
  });

  // Add event listeners
  hamburger.addEventListener('click', toggleSideMenu);
  cartIcon.addEventListener('click', toggleCart);
  closeCart.addEventListener('click', toggleCart);
  checkoutBtn.addEventListener('click', handleCheckout);
  
  // Add event listeners to category toggles
  categoryToggles.forEach(toggle => {
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCategory(toggle.id.split('-')[0]);
    });
  });

  // Add event listeners to expand buttons
  expandButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      const categoryHeader = button.closest('.category-header');
      const categoryId = categoryHeader.querySelector('h2').id.split('-')[0];
      toggleCategory(categoryId);
    });
  });

  // Open all categories by default
  ['dishes', 'beverages', 'desserts', 'salads'].forEach(category => {
    const categoryList = document.getElementById(`${category}-list`);
    const categoryBox = categoryList.closest('.category-box');
    
    // Ensure proper display and classes
    categoryList.style.display = 'flex';
    categoryList.classList.remove('collapsed');
    categoryBox.classList.add('open');
    
    // Check for scroll buttons
    const scrollButtons = categoryBox.querySelectorAll('.menu-scroll-button');
    if (categoryList) {
      const hasScrollRight = categoryList.scrollWidth > categoryList.clientWidth;
      scrollButtons.forEach(button => {
        if (button.classList.contains('right')) {
          button.classList.toggle('visible', hasScrollRight);
        }
      });
    }
  });
  
  // Fetch menu items from Firestore
  fetchMenuItems();
  
  // Initialize drag scrolling
  initializeDragScroll();
  
  // Initialize cart
  updateCartDisplay();

  // Add test menu item
  setTimeout(() => {
    addMenuItem('dishes', {
      id: 'test-dish-1',
      name: 'Special Sisig',
      price: 180,
      category: 'dishes',
      image: 'https://images.unsplash.com/photo-1601314002592-b8734bca6604?w=400'
    });
  }, 1000);
});

// Function to check user type
async function checkUserType(userId) {
  try {
    // Check if user is a vendor
    const vendorDoc = await getDoc(doc(db, 'vendors', userId));
    if (vendorDoc.exists()) {
      // Set isVendor to true
      window.isVendor = true;
      // Show vendor options
      const billingItem = document.querySelector('.dashboard-item[onclick*="Billing.html"]');
      const salesItem = document.querySelector('.dashboard-item[onclick*="Sales.html"]');
      if (billingItem) billingItem.style.display = 'flex';
      if (salesItem) salesItem.style.display = 'flex';
    } else {
      // Not a vendor, hide vendor options
      hideVendorOptions();
    }
  } catch (error) {
    console.error('Error checking user type:', error);
    hideVendorOptions();
  }
}

// Hide vendor options
function hideVendorOptions() {
  window.isVendor = false;
  const billingItem = document.querySelector('.dashboard-item[onclick*="Billing.html"]');
  const salesItem = document.querySelector('.dashboard-item[onclick*="Sales.html"]');
  if (billingItem) billingItem.style.display = 'none';
  if (salesItem) salesItem.style.display = 'none';
}

// Create sample menu items if database is empty
async function createSampleMenuItems() {
  try {
    console.log('Checking if we need to create sample menu items...');
    const menuSnapshot = await getDocs(collection(db, 'menu'));
    
    if (!menuSnapshot.empty) {
      console.log('Menu items already exist, skipping creation.');
      return false;
    }
    
    console.log('Creating sample menu items...');
    
    // Sample menu items by category
    const sampleItems = {
      dishes: [
        { name: 'Adobo', price: 150, description: 'A classic Filipino dish of meat marinated in vinegar, soy sauce, and garlic, then slowly cooked until tender.', imageUrl: 'https://images.unsplash.com/photo-1600891963935-9e9544daf776?w=400' },
        { name: 'Sinigang', price: 180, description: 'A sour and savory Filipino soup made with tamarind, various vegetables, and your choice of meat or seafood.', imageUrl: 'https://images.unsplash.com/photo-1576675784432-994941412b3d?w=400' },
        { name: 'Kare-Kare', price: 200, description: 'A rich and creamy Filipino stew made with oxtail and vegetables in a peanut sauce. Served with shrimp paste on the side.', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Kare-kare_oxtail_stew_1.jpg/800px-Kare-kare_oxtail_stew_1.jpg' },
        { name: 'Lechon Kawali', price: 220, description: 'Crispy deep-fried pork belly slices served with a special dipping sauce.', imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQQBWYDGzBuFpgqhTiSG2_3L5HQDVS7eTn2lw&usqp=CAU' }
      ],
      beverages: [
        { name: 'Iced Tea', price: 45, description: 'Refreshing sweetened tea served over ice, perfect for hot days.', imageUrl: 'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=400' },
        { name: 'Calamansi Juice', price: 40, description: 'Fresh calamansi juice sweetened to perfection, a Filipino citrus favorite.', imageUrl: 'https://images.unsplash.com/photo-1608575009403-39d81723501f?w=400' },
        { name: 'Buko Juice', price: 60, description: 'Fresh young coconut water with tender coconut meat.', imageUrl: 'https://images.unsplash.com/photo-1540163502417-9507412e037b?w=400' }
      ],
      desserts: [
        { name: 'Leche Flan', price: 80, description: 'A smooth and creamy Filipino caramel custard made with egg yolks and milk.', imageUrl: 'https://images.unsplash.com/photo-1586920740099-f3760a1e65ed?w=400' },
        { name: 'Halo-Halo', price: 95, description: 'A popular Filipino dessert with shaved ice, sweet beans, fruits, and ice cream.', imageUrl: 'https://images.unsplash.com/photo-1605824725469-1302d591c909?w=400' },
        { name: 'Bibingka', price: 65, description: 'Traditional Filipino rice cake cooked in banana leaves, topped with salted egg and cheese.', imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTeNdmXvBnL5XSsXDlQuWUe5IFpnkbS68ZI7Q&usqp=CAU' }
      ],
      salads: [
        { name: 'Fruit Salad', price: 90, description: 'A sweet and creamy mix of fresh tropical fruits in cream.', imageUrl: 'https://images.unsplash.com/photo-1583289545088-34a6b3c6a8a4?w=400' },
        { name: 'Ensaladang Talong', price: 110, description: 'Grilled eggplant salad with tomatoes, onions, and vinegar dressing.', imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTx7oaAQBeRTvHk6Iw_3pjJXrRmF_0ZfDMwaw&usqp=CAU' },
        { name: 'Green Mango Salad', price: 85, description: 'Tangy green mango strips with shrimp paste dressing.', imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRHiqSJ1HSoqVrRlvqpVMxRYkUqJ3eSJLLu7w&usqp=CAU' }
      ]
    };
    
    // Add items to Firestore
    for (const [category, items] of Object.entries(sampleItems)) {
      for (const item of items) {
        await addDoc(collection(db, 'menu'), {
          ...item,
          category: category,
          createdAt: new Date().toISOString(),
          available: true
        });
      }
    }
    
    console.log('Sample menu items created successfully!');
    return true;
  } catch (error) {
    console.error('Error creating sample menu items:', error);
    return false;
  }
}

// Fetch menu items from Firestore
async function fetchMenuItems() {
  try {
    console.log('Fetching menu items from Firestore...');
    
    // Check if we need to create sample data
    const shouldReload = await createSampleMenuItems();
    
    // Clear existing menu items
    ['dishes', 'beverages', 'desserts', 'salads'].forEach(category => {
      const categoryList = document.getElementById(`${category}-list`);
      if (categoryList) {
        // Keep the container but remove all children
        while (categoryList.firstChild) {
          categoryList.removeChild(categoryList.firstChild);
        }
      }
    });
    
    // Get menu items from Firestore
    const menuSnapshot = await getDocs(collection(db, 'menu'));
    
    if (menuSnapshot.empty) {
      console.log('No menu items found.');
      return;
    }
    
    // Process menu items
    menuSnapshot.forEach(doc => {
      const itemData = doc.data();
      itemData.id = doc.id; // Add document ID to item data
      
      // Add item to appropriate category
      if (itemData.category && document.getElementById(`${itemData.category}-list`)) {
        addMenuItem(itemData.category, itemData);
      } else {
        console.warn(`Unknown category or missing container for item: ${itemData.name}`);
      }
    });
    
    console.log('Menu items loaded successfully.');
    
    // Re-initialize drag scrolling after adding items
    initializeDragScroll();
    
  } catch (error) {
    console.error('Error fetching menu items:', error);
  }
}

// Initialize menu items from page
function initializeMenuItems() {
  const menuItems = document.querySelectorAll('.menu-item');
  menuItems.forEach(item => {
    attachMenuItemListeners(item);
  });
}

// Attach event listeners to a menu item
function attachMenuItemListeners(item) {
  // Add click event for the whole item - using onclick for better compatibility
  item.onclick = function(e) {
    // Check if we're not in the middle of a drag operation
    const menuList = this.closest('.menu-items');
    if (menuList && menuList.isDragging) {
      return;
    }

    const itemId = this.dataset.id || this.getAttribute('data-id');
    const itemName = this.dataset.name || this.getAttribute('data-name');
    const itemPrice = parseFloat(this.dataset.price || this.getAttribute('data-price'));
    const itemCategory = this.dataset.category || this.getAttribute('data-category');
    const itemImage = this.querySelector('img').src;
    const itemDescription = this.dataset.description || this.getAttribute('data-description') || itemDescriptions[itemId] || 'No description available.';
    
    console.log('Item clicked:', itemName);
    
    // Show the item details modal
    showItemDetailsModal({
      id: itemId,
      name: itemName,
      price: itemPrice,
      category: itemCategory,
      image: itemImage,
      description: itemDescription
    });
  };
  
  // Make sure the item is clickable visually
  item.style.cursor = 'pointer';
  
  // Add cart hover effect
  const cartHover = item.querySelector('.cart-hover');
  if (cartHover) {
    cartHover.addEventListener('mouseenter', () => {
      item.classList.add('hovered');
    });
    cartHover.addEventListener('mouseleave', () => {
      item.classList.remove('hovered');
    });
  }
}

// Function to add new menu item
function addMenuItem(categoryId, itemData) {
  console.log('Adding menu item:', itemData);
  const categoryList = document.getElementById(`${categoryId}-list`);
  if (!categoryList) {
    console.error(`Category list not found for: ${categoryId}`);
    return;
  }

  const menuItem = document.createElement('div');
  menuItem.className = 'menu-item';
  
  // Set data attributes explicitly
  menuItem.setAttribute('data-id', itemData.id);
  menuItem.setAttribute('data-name', itemData.name);
  menuItem.setAttribute('data-price', itemData.price);
  menuItem.setAttribute('data-category', categoryId);
  
  // Add description to data attribute and itemDescriptions global object
  if (itemData.description) {
    menuItem.setAttribute('data-description', itemData.description);
    itemDescriptions[itemData.id] = itemData.description;
  }
  
  // Make sure we use the right image property (itemData.image or itemData.imageUrl)
  const imageUrl = itemData.imageUrl || itemData.image || 'https://via.placeholder.com/150';
  
  menuItem.innerHTML = `
    <img src="${imageUrl}" alt="${itemData.name}">
    <div class="cart-hover"><i class="fas fa-cart-plus"></i></div>
    <div class="cart-overlay"><i class="fas fa-check-circle"></i></div>
    <p>${itemData.name}</p>
    <div class="item-price">₱${itemData.price.toFixed(2)}</div>
  `;

  // Add to category list
  categoryList.appendChild(menuItem);
  
  // Make cursor appearance indicate clickability
  menuItem.style.cursor = 'pointer';
  
  // Attach event listeners
  attachMenuItemListeners(menuItem);
  
  console.log('Menu item added successfully:', itemData.name);
}

// Toggle side menu
function toggleSideMenu() {
  document.body.classList.toggle('drawer-open');
}

// Toggle category display
function toggleCategory(category) {
  const categoryList = document.getElementById(`${category}-list`);
  const categoryBox = categoryList.closest('.category-box');
  const scrollButtons = categoryBox.querySelectorAll('.menu-scroll-button');
  const ANIMATION_DURATION = 500; // Increased to 500ms to match CSS
  
  if (categoryList) {
    const isCollapsed = categoryList.classList.contains('collapsed');
    
    if (isCollapsed) {
      // Expand the menu
      categoryList.classList.remove('collapsed');
      categoryList.style.display = 'flex';
      categoryBox.classList.add('open');
      
      // Wait for animation to complete before showing scroll buttons
      setTimeout(() => {
        const hasScrollRight = categoryList.scrollWidth > categoryList.clientWidth;
        scrollButtons.forEach(button => {
          if (button.classList.contains('right')) {
            button.classList.toggle('visible', hasScrollRight);
          }
        });
      }, ANIMATION_DURATION);
    } else {
      // Collapse the menu
      categoryList.classList.add('collapsed');
      categoryBox.classList.remove('open');
      scrollButtons.forEach(button => button.classList.remove('visible'));
      
      // Remove display:flex after animation completes
      setTimeout(() => {
        if (categoryList.classList.contains('collapsed')) {
      categoryList.style.display = 'none';
        }
      }, ANIMATION_DURATION);
    }
  }
}

// Toggle cart modal
function toggleCart() {
  isCartOpen = !isCartOpen;
  cartModal.classList.toggle('active', isCartOpen);
  
  // Update cart display when opening
  if (isCartOpen) {
    updateCartDisplay();
  }
}

// Show item details modal
function showItemDetailsModal(itemData) {
  console.log('Showing item details modal for:', itemData.name);
  currentItem = itemData;
  
  // Set modal content
  modalItemImage.src = itemData.image;
  modalItemName.textContent = itemData.name;
  modalItemPrice.textContent = itemData.price.toFixed(2);
  modalItemDescription.textContent = itemData.description || itemDescriptions[itemData.id] || 'A delicious addition to our menu.';
  itemQuantityInput.value = '1';
  
  // Ensure modal is visible with proper z-index
  itemDetailsModal.style.display = 'flex';
  itemDetailsModal.style.zIndex = '1000';
  itemDetailsModal.classList.add('active');
  
  // Log for debugging
  console.log('Modal should be visible now');
}

// Hide item details modal
function hideItemDetailsModal() {
  itemDetailsModal.classList.remove('active');
  currentItem = null;
}

// Quantity controls
decreaseQuantity.addEventListener('click', () => {
  const currentValue = parseInt(itemQuantityInput.value);
  if (currentValue > 1) {
    itemQuantityInput.value = currentValue - 1;
  }
});

increaseQuantity.addEventListener('click', () => {
  const currentValue = parseInt(itemQuantityInput.value);
  if (currentValue < 99) {
    itemQuantityInput.value = currentValue + 1;
  }
});

// Prevent manual input
itemQuantityInput.addEventListener('keydown', (e) => {
  e.preventDefault();
  return false;
});

// Prevent paste
itemQuantityInput.addEventListener('paste', (e) => {
  e.preventDefault();
  return false;
});

// Prevent drag and drop
itemQuantityInput.addEventListener('drop', (e) => {
  e.preventDefault();
  return false;
});

// Modal controls
closeItemDetails.addEventListener('click', hideItemDetailsModal);
cancelAddToCart.addEventListener('click', hideItemDetailsModal);

confirmAddToCart.addEventListener('click', () => {
  if (currentItem) {
    const quantity = parseInt(itemQuantityInput.value);
    const existingItemIndex = cartItems.findIndex(item => item.id === currentItem.id);
    
    if (existingItemIndex !== -1) {
      // If item already exists, increase quantity
      cartItems[existingItemIndex].quantity += quantity;
    } else {
      // Otherwise add new item with specified quantity
      cartItems.push({
        ...currentItem,
        quantity: quantity
      });
    }
    
    // Update cart display and save
    updateCartDisplay();
    
    // Hide modal
    hideItemDetailsModal();
    
    // Show cart modal
    if (!isCartOpen) {
      toggleCart();
    }
  }
});

// Close modal when clicking outside
itemDetailsModal.addEventListener('click', (e) => {
  if (e.target === itemDetailsModal) {
    hideItemDetailsModal();
  }
});

// Save cart to localStorage
function saveCartToStorage() {
  localStorage.setItem('cartItems', JSON.stringify(cartItems));
}

// Update cart display
function updateCartDisplay() {
  // Update cart count
  const totalItems = cartItems.reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = totalItems;
  cartCount.classList.toggle('visible', totalItems > 0);
  
  // Update cart items
  if (cartItems.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-shopping-cart"></i>
        <p>Your cart is empty</p>
      </div>
    `;
    checkoutBtn.disabled = true;
  } else {
    cartItemsContainer.innerHTML = cartItems.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div class="cart-item-details">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">₱${item.price.toFixed(2)}</div>
        </div>
        <div class="cart-item-quantity">
          <button class="quantity-btn" onclick="removeFromCart('${item.id}')">
            <i class="fas fa-minus"></i>
          </button>
          <span>${item.quantity}</span>
          <button class="quantity-btn" onclick="addToCart({id:'${item.id}',name:'${item.name}',price:${item.price},category:'${item.category}',image:'${item.image}'})">
            <i class="fas fa-plus"></i>
          </button>
        </div>
      </div>
    `).join('');
    checkoutBtn.disabled = false;
  }
  
  // Update total price
  const totalPrice = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  cartTotalPrice.textContent = `₱${totalPrice.toFixed(2)}`;
  
  // Save to localStorage
  saveCartToStorage();
}

// Remove item from cart
function removeFromCart(itemId) {
  const existingItemIndex = cartItems.findIndex(item => item.id === itemId);
  
  if (existingItemIndex !== -1) {
    if (cartItems[existingItemIndex].quantity > 1) {
      // If quantity > 1, decrease quantity
      cartItems[existingItemIndex].quantity -= 1;
    } else {
      // Otherwise remove item completely
      cartItems.splice(existingItemIndex, 1);
    }
    
    // Update cart display and save
    updateCartDisplay();
  }
}

// Handle checkout
async function handleCheckout() {
  if (cartItems.length === 0) {
    alert('Your cart is empty. Please add some items before checking out.');
    return;
  }
  
  try {
    // Check if user is logged in
    const user = auth.currentUser;
    if (!user) {
      alert('Please log in to complete your order.');
      window.location.href = 'UserLogin.html';
      return;
    }
    
    // Create order in Firestore
    const orderData = {
      userId: user.uid,
      items: cartItems,
      status: 'pending',
      total: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // Add order to orders collection
    const orderRef = await addDoc(collection(db, 'orders'), orderData);
    
    // Clear user's cart in Firestore if it exists
    const cartRef = doc(db, 'cart', user.uid);
    await setDoc(cartRef, { items: [] });
    
    // Clear local cart
    cartItems = [];
    saveCartToStorage();
    updateCartDisplay();
    toggleCart();
    
    // Show checkout message
    alert(`Thank you for your order! Order #${orderRef.id} will be ready for pickup soon.`);
  } catch (error) {
    console.error('Error during checkout:', error);
    alert('There was an error processing your order. Please try again.');
  }
}

function updateCartUI() {
  const cartItems = document.getElementById('cart-items');
  const cartCount = document.getElementById('cart-count');
  const cartTotalPrice = document.getElementById('cart-total-price');
  const checkoutBtn = document.getElementById('checkout-btn');
  
  // Clear the cart items container
  cartItems.innerHTML = '';
  
  let total = 0;
  let itemCount = 0;
  
  // Loop through cart items and create elements
  cartItems.forEach((item) => {
    itemCount += item.quantity;
    total += item.price * item.quantity;
    
    const cartItem = document.createElement('div');
    cartItem.className = 'cart-item';
    cartItem.innerHTML = `
      <img src="${item.image}" alt="${item.name}">
      <div class="cart-item-details">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">₱${item.price.toFixed(2)}</div>
        <div class="cart-item-quantity">
          <button class="quantity-btn minus" onclick="updateQuantity('${item.id}', ${item.quantity - 1})">-</button>
          <span>${item.quantity}</span>
          <button class="quantity-btn plus" onclick="updateQuantity('${item.id}', ${item.quantity + 1})">+</button>
        </div>
      </div>
    `;
    cartItems.appendChild(cartItem);
  });
  
  // Update cart count and total
  cartCount.textContent = itemCount;
  cartTotalPrice.textContent = `₱${total.toFixed(2)}`;
  
  // Show empty cart message if no items
  if (cartItems.length === 0) {
    cartItems.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-shopping-cart"></i>
        <p>Your cart is empty</p>
      </div>
    `;
    checkoutBtn.disabled = true;
  } else {
    checkoutBtn.disabled = false;
  }
}

// Add scroll buttons to menu lists
function addScrollButtons(menuList) {
  const categoryBox = menuList.closest('.category-box');
  
  // Create buttons
  const leftButton = document.createElement('button');
  leftButton.className = 'menu-scroll-button left';
  leftButton.innerHTML = '<i class="fas fa-chevron-left"></i>';
  
  const rightButton = document.createElement('button');
  rightButton.className = 'menu-scroll-button right';
  rightButton.innerHTML = '<i class="fas fa-chevron-right"></i>';
  
  // Add buttons to category box
  categoryBox.appendChild(leftButton);
  categoryBox.appendChild(rightButton);
  
  // Scroll handling
  leftButton.addEventListener('click', () => {
    // Hide button instantly
    leftButton.classList.remove('visible');
    
    menuList.scrollBy({ left: -200, behavior: 'smooth' }).then(() => {
      // Check visibility after scroll completes
      updateScrollButtons();
    }).catch(() => {
      // For browsers that don't support Promise-based scrolling
      setTimeout(updateScrollButtons, 300);
    });
  });
  
  rightButton.addEventListener('click', () => {
    // Hide button instantly
    rightButton.classList.remove('visible');
    
    menuList.scrollBy({ left: 200, behavior: 'smooth' }).then(() => {
      // Check visibility after scroll completes
      updateScrollButtons();
    }).catch(() => {
      // For browsers that don't support Promise-based scrolling
      setTimeout(updateScrollButtons, 300);
    });
  });
  
  // Update button visibility
  function updateScrollButtons() {
    // Don't show buttons if menu is collapsed
    if (menuList.style.display === 'none') {
      leftButton.classList.remove('visible');
      rightButton.classList.remove('visible');
      return;
    }
    
    const hasScrollLeft = menuList.scrollLeft > 0;
    const hasScrollRight = menuList.scrollLeft < (menuList.scrollWidth - menuList.clientWidth);
    
    leftButton.classList.toggle('visible', hasScrollLeft);
    rightButton.classList.toggle('visible', hasScrollRight);
  }
  
  // Add scroll event listener
  menuList.addEventListener('scroll', updateScrollButtons);
  
  // Update on resize
  window.addEventListener('resize', updateScrollButtons);
  
  // Initial check
  updateScrollButtons();
  
  return { leftButton, rightButton, updateScrollButtons };
}

// Add drag scrolling to menu lists
function initializeDragScroll() {
  const menuLists = document.querySelectorAll('.menu-items');
  
  menuLists.forEach(menuList => {
    let isDown = false;
    let startX;
    let scrollLeft;
    let isDragging = false;
    
    // Add scroll buttons
    const { updateScrollButtons } = addScrollButtons(menuList);

    menuList.addEventListener('mousedown', (e) => {
      isDown = true;
      menuList.style.cursor = 'grabbing';
      startX = e.pageX - menuList.offsetLeft;
      scrollLeft = menuList.scrollLeft;
      
      // Prevent images from being dragged
      e.preventDefault();
    });

    menuList.addEventListener('mouseleave', () => {
      isDown = false;
      isDragging = false;
      menuList.style.cursor = 'grab';
    });

    menuList.addEventListener('mouseup', (e) => {
      isDown = false;
      menuList.style.cursor = 'grab';
      
      // If we were dragging, prevent the click event
      if (isDragging) {
        e.stopPropagation();
      }
      
      // Reset drag state after a short delay
      setTimeout(() => {
        isDragging = false;
      }, 100);
    });

    menuList.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - menuList.offsetLeft;
      const walk = (x - startX) * 2;
      if (Math.abs(walk) > 5) {
        isDragging = true;
      }
      menuList.scrollLeft = scrollLeft - walk;
      
      // Update scroll buttons after drag
      updateScrollButtons();
    });
  });
}