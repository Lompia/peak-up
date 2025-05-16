// MenuList.js - Main script for menu functionality with Firebase Firestore integration

// Global variables for Firebase and app state
let auth, db;
let currentItemId = null;

// Function to show item details modal
function showDirectItemModal(item) {
  console.log('showDirectItemModal called with:', item);
  
  const modal = document.getElementById('item-details-modal');
  const modalName = document.getElementById('modal-item-name');
  const modalPrice = document.getElementById('modal-item-price');
  const modalDescription = document.getElementById('modal-item-description');
  const modalImage = document.getElementById('modal-item-image');
  const modalQuantity = document.getElementById('modal-item-quantity');
  const modalCategory = document.getElementById('modal-item-category');
  
  if (!modal || !modalName || !modalPrice || !modalDescription || !modalImage || !modalQuantity || !modalCategory) {
    console.error('One or more modal elements not found');
    return;
  }
  
  // Get item details
  const name = item.getAttribute('data-name');
  const price = item.getAttribute('data-price');
  const description = item.getAttribute('data-description') || 'No description available';
  const image = item.getAttribute('data-image') || '../FinalAssets/default-food.jpg';
  const category = item.getAttribute('data-category');
  
  if (!name || !price || !category) {
    console.error('Required item attributes missing');
    return;
  }
  
  // Update modal content
  modalName.textContent = name;
  modalPrice.textContent = `₱${price}`;
  modalDescription.textContent = description;
  modalImage.src = image;
  modalCategory.textContent = category;
  modalQuantity.value = '1';
  
  // Store current item ID
  currentItemId = item.getAttribute('data-id');
  
  // Show modal
  modal.style.display = 'block';
  
  // Close modal when clicking outside
  window.onclick = function(event) {
    if (event.target === modal) {
      modal.style.display = 'none';
    }
  };
  
  // Close modal when clicking close button
  const closeBtn = document.getElementsByClassName('close')[0];
  if (closeBtn) {
    closeBtn.onclick = function() {
      modal.style.display = 'none';
    };
  }
}

// Make the function globally available
window.showDirectItemModal = showDirectItemModal;
window.initializeCartFunctionality = initializeCartFunctionality;

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  console.log('DOM loaded, initializing app...');
  
  // Initialize Firebase
  if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    
    // Check for user authentication
    auth.onAuthStateChanged(function(user) {
      if (user) {
        console.log('User is logged in:', user.uid);
        checkUserType(user.uid);
        fetchCartItems();
      } else {
        console.log('No user is logged in');
        hideVendorOptions();
      }
    });
    
    // Initialize menu items click handlers
    const menuItems = document.querySelectorAll('.menu-item');
    console.log('Found menu items:', menuItems.length);
    
    menuItems.forEach(function(item) {
      item.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        console.log('Menu item clicked:', this.getAttribute('data-name'));
        showDirectItemModal(this);
      };
    });
    
    // Initialize other components
    initializeMenu();
    initializeCartFunctionality();
    initializeDragScroll();
    
    console.log('App initialization complete');
  } else {
    console.error('Firebase SDK not loaded. Make sure to include the Firebase scripts.');
  }
});

// Update cart in localStorage and Firebase whenever it changes
function updateLocalStorage() {
  // Save to localStorage as backup
  localStorage.setItem('cartItems', JSON.stringify(cartItems));
  
  // Save to Firestore if user is logged in
  if (auth && auth.currentUser && db) {
    db.collection('cart').doc(auth.currentUser.uid).set({ 
      items: cartItems,
      updatedAt: new Date()
    }).catch(error => {
      console.error('Error updating cart in Firestore:', error);
    });
  }
}

// User type check
let isVendor = false; // Set to false for customer view, true for vendor view
let cartItems = [];

// Function to fetch menu items from Firestore
async function fetchMenuItems() {
  try {
    const db = firebase.firestore();
    const menuCollection = db.collection('menu');
    const snapshot = await menuCollection.get();
    
    if (snapshot.empty) {
      console.log('No menu items found in Firestore');
      return;
    }
    
    const menuItems = [];
    snapshot.forEach(doc => {
      const item = doc.data();
      menuItems.push({
        id: doc.id,
        ...item
      });
    });
    
    updateMenuDisplay(menuItems);
  } catch (error) {
    console.error('Error fetching menu items:', error);
  }
}

// Function to update menu display
function updateMenuDisplay(menuItems) {
  menuItems.forEach(item => {
    const categoryList = document.getElementById(`${item.category}-list`);
    if (!categoryList) return;
    
    const menuItemDiv = document.createElement('div');
    menuItemDiv.className = 'menu-item';
    menuItemDiv.setAttribute('data-id', item.id);
    menuItemDiv.setAttribute('data-name', item.name);
    menuItemDiv.setAttribute('data-price', item.price);
    menuItemDiv.setAttribute('data-category', item.category);
    
    menuItemDiv.innerHTML = `
      <img src="${item.imageUrl}" alt="${item.name}">
      <div class="cart-hover"><i class="fas fa-cart-plus"></i></div>
      <div class="cart-overlay"><i class="fas fa-check-circle"></i></div>
      <p>${item.name}</p>
    `;
    
    categoryList.appendChild(menuItemDiv);
  });
}

// Function to display menu items
function displayMenuItems(items) {
  const menuContainer = document.getElementById('menu-items');
  if (!menuContainer) return;

  menuContainer.innerHTML = '';

  items.forEach(item => {
    const itemElement = document.createElement('div');
    itemElement.className = 'menu-item';
    itemElement.innerHTML = `
      <img src="${item.imageUrl}" alt="${item.name}">
      <div class="menu-item-details">
        <h3>${item.name}</h3>
        <p>${item.description}</p>
        <div class="menu-item-footer">
          <span class="price">₱${item.price.toFixed(2)}</span>
          <button class="add-to-cart" onclick="addToCart(${JSON.stringify(item)})">Add to Cart</button>
        </div>
      </div>
    `;
    menuContainer.appendChild(itemElement);
  });
}

// Function to show item details modal (removed duplicate)
// function showDirectItemModal(item) {
  // Get item data from the element
  const itemId = item.getAttribute('data-id');
  const itemName = item.getAttribute('data-name');
  const itemPrice = parseFloat(item.getAttribute('data-price'));
  const itemCategory = item.getAttribute('data-category');
  const itemImage = item.querySelector('img').src;
  
  // Get description from predefined list
  const descriptions = {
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
  
  const itemDescription = descriptions[itemId] || 'A delicious menu item.';
  
  // Remove any existing modals
  const existingModal = document.getElementById('direct-item-modal');
  if (existingModal) {
    existingModal.remove();
  }
  
  // Create modal container
  const modalContainer = document.createElement('div');
  modalContainer.id = 'direct-item-modal';
  modalContainer.style.position = 'fixed';
  modalContainer.style.top = '0';
  modalContainer.style.left = '0';
  modalContainer.style.width = '100%';
  modalContainer.style.height = '100%';
  modalContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
  modalContainer.style.display = 'flex';
  modalContainer.style.justifyContent = 'center';
  modalContainer.style.alignItems = 'center';
  modalContainer.style.zIndex = '1000';
  
  // Create modal content
  const modalContent = document.createElement('div');
  modalContent.style.backgroundColor = 'white';
  modalContent.style.borderRadius = '10px';
  modalContent.style.width = '90%';
  modalContent.style.maxWidth = '400px';
  modalContent.style.maxHeight = '90vh';
  modalContent.style.overflow = 'auto';
  modalContent.style.position = 'relative';
  modalContent.style.padding = '0';
  modalContent.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.15)';
  
  // Close button
  const closeButton = document.createElement('div');
  closeButton.innerHTML = '×';
  closeButton.style.position = 'absolute';
  closeButton.style.top = '10px';
  closeButton.style.right = '15px';
  closeButton.style.fontSize = '24px';
  closeButton.style.cursor = 'pointer';
  closeButton.style.color = 'white';
  closeButton.style.zIndex = '10';
  closeButton.style.textShadow = '0 0 3px rgba(0, 0, 0, 0.5)';
  
  closeButton.addEventListener('click', function() {
    modalContainer.remove();
  });
  
  modalContent.innerHTML = `
    <div style="width: 100%; height: 200px; overflow: hidden; border-radius: 10px 10px 0 0; position: relative;">
      <img src="${itemImage}" alt="${itemName}" style="width: 100%; height: 100%; object-fit: cover;">
    </div>
    <div style="padding: 20px;">
      <h3 style="margin: 0 0 10px 0; font-size: 24px;">${itemName}</h3>
      <p style="margin: 0 0 15px 0; color: #2ecc71; font-size: 20px; font-weight: bold;">₱${itemPrice.toFixed(2)}</p>
      <p style="margin: 0 0 20px 0; color: #666; line-height: 1.5;">${itemDescription}</p>
      <div style="display: flex; align-items: center; margin-bottom: 20px;">
        <label style="margin-right: 10px;">Quantity:</label>
        <div style="display: flex; align-items: center; border: 1px solid #ddd; border-radius: 5px;">
          <button onclick="decrementQuantity()" style="padding: 5px 10px; border: none; background: none; cursor: pointer;">-</button>
          <input type="number" id="quantity" value="1" min="1" style="width: 50px; text-align: center; border: none; padding: 5px;">
          <button onclick="incrementQuantity()" style="padding: 5px 10px; border: none; background: none; cursor: pointer;">+</button>
        </div>
      </div>
      <div style="display: flex; gap: 10px;">
        <button onclick="modalContainer.remove()" style="flex: 1; padding: 10px; border: 1px solid #ddd; background: white; border-radius: 5px; cursor: pointer;">Cancel</button>
        <button onclick="addToCartFromModal('${itemId}', '${itemName}', ${itemPrice}, '${itemCategory}', '${itemImage}')" style="flex: 1; padding: 10px; background: #2ecc71; color: white; border: none; border-radius: 5px; cursor: pointer;">Add to Cart</button>
      </div>
    </div>
  `;
  
  modalContainer.appendChild(modalContent);
  document.body.appendChild(modalContainer);
}

// Function to add item to cart from modal
function addToCartFromModal(id, name, price, category, image) {
  const quantityInput = document.getElementById('modal-item-quantity');
  const quantity = parseInt(quantityInput ? quantityInput.value : 1) || 1;
  const item = { id, name, price: parseFloat(price), category, imageUrl: image, quantity };
  addToCart(item);
  const modal = document.getElementById('item-details-modal');
  if (modal) modal.style.display = 'none';
}

// Function to increment quantity in modal
function incrementQuantity() {
  const input = document.getElementById('modal-item-quantity');
  if (!input) return;
  
  const currentValue = parseInt(input.value) || 1;
  input.value = currentValue + 1;
}

// Function to decrement quantity in modal
function decrementQuantity() {
  const input = document.getElementById('modal-item-quantity');
  if (!input) return;
  
  const currentValue = parseInt(input.value) || 1;
  if (currentValue > 1) {
    input.value = currentValue - 1;
  }
}

// Function to toggle cart
function toggleCart() {
  const cartModal = document.getElementById('cart-modal');
  cartModal.classList.toggle('active');
  isCartOpen = !isCartOpen;
  updateCartDisplay();
}

// Initialize event listeners when the DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  // Set up menu item click handlers
  const menuItems = document.querySelectorAll('.menu-item');
  menuItems.forEach(item => {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      showDirectItemModal(this);
    });
    
    // Add hover effects
    item.addEventListener('mouseenter', function() {
      const cartHover = this.querySelector('.cart-hover');
      if (cartHover) cartHover.style.opacity = '1';
    });
    
    item.addEventListener('mouseleave', function() {
      const cartHover = this.querySelector('.cart-hover');
      if (cartHover) cartHover.style.opacity = '0';
    });
  });
  
  // Set up cart toggle
  document.getElementById('close-cart').addEventListener('click', function() {
    document.getElementById('cart-modal').classList.remove('active');
  });
  
  // Set up checkout button
  document.getElementById('checkout-btn').addEventListener('click', function() {
    // Add checkout logic here
    alert('Proceeding to checkout...');
  });
  
  // Initialize cart display
  updateCartDisplay();
});

// Function to update cart display
function updateCartDisplay() {
  const cartItemsContainer = document.getElementById('cart-items');
  const cartTotalPrice = document.getElementById('cart-total-price');
  const cartCount = document.getElementById('cart-count');
  
  if (!cartItemsContainer || !cartTotalPrice) return;
  
  // Clear current cart items
  cartItemsContainer.innerHTML = '';
  
  // Calculate total and update display
  let total = 0;
  let itemCount = 0;
  
  cartItems.forEach(item => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    itemCount += item.quantity;
    
    const itemElement = document.createElement('div');
    itemElement.className = 'cart-item';
    itemElement.innerHTML = `
      <div class="cart-item-image">
        <img src="${item.imageUrl}" alt="${item.name}">
      </div>
      <div class="cart-item-details">
        <h4>${item.name}</h4>
        <p>₱${item.price.toFixed(2)} x ${item.quantity}</p>
      </div>
      <div class="cart-item-total">
        ₱${itemTotal.toFixed(2)}
      </div>
      <button class="remove-item" onclick="removeFromCart('${item.id}')">×</button>
    `;
    
    cartItemsContainer.appendChild(itemElement);
  });
  
  // Update total price
  cartTotalPrice.textContent = `₱${total.toFixed(2)}`;
  
  // Update cart count
  if (cartCount) {
    cartCount.textContent = itemCount;
    cartCount.style.display = itemCount > 0 ? 'block' : 'none';
  }
}

// Function to remove item from cart
async function removeFromCart(itemId) {
  try {
    const user = firebase.auth().currentUser;
    if (!user) {
      alert('Please log in to remove items from cart');
      return;
    }
    
    const db = firebase.firestore();
    const cartRef = db.collection('carts').doc(user.uid);
    
    // Update Firestore
    await cartRef.update({
      items: firebase.firestore.FieldValue.arrayRemove(
        cartItems.find(item => item.id === itemId)
      ),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    // Update local cart
    cartItems = cartItems.filter(item => item.id !== itemId);
    localStorage.setItem('cartItems', JSON.stringify(cartItems));
    
    // Update display
    updateCartDisplay();
    
  } catch (error) {
    console.error('Error removing from cart:', error);
    alert('Failed to remove item from cart. Please try again.');
  }
}

// Function to initialize cart functionality
async function initializeCartFunctionality() {
  console.log('Initializing cart functionality');
  
  const user = firebase.auth().currentUser;
  if (!user) return;

  const cartIcon = document.getElementById('cart-icon');
  const cartPanel = document.getElementById('cart-panel');
  const closeCart = document.getElementById('close-cart');
  const cartItemsContainer = document.getElementById('cart-items');
  const cartTotalPrice = document.getElementById('cart-total-price');
  const checkoutBtn = document.getElementById('checkout-btn');

  // Fetch user's cart from Firestore
  function fetchCartItems() {
    if (!user) return;
    db.collection('carts').doc(user.uid).get()
      .then((doc) => {
        if (doc.exists) {
          cartItems = doc.data().items || [];
          updateCartDisplay();
        }
      })
      .catch(error => {
        console.error('Error fetching cart items:', error);
      });
  }

  // Add event listeners to cart items
  cartItemsContainer.addEventListener('click', function(event) {
    const target = event.target;
    if (target.classList.contains('remove-btn')) {
      const itemId = target.dataset.id;
      removeFromCart(itemId);
    } else if (target.classList.contains('increase-btn')) {
      const index = parseInt(target.dataset.index);
      updateQuantity(index, 1);
    } else if (target.classList.contains('decrease-btn')) {
      const index = parseInt(target.dataset.index);
      updateQuantity(index, -1);
    }
  });

  // Add event listener to checkout button
  checkoutBtn.addEventListener('click', handleCheckout);

  // Initial cart fetch
  fetchCartItems();
  
  console.log('Cart functionality initialized');
}

// Function to initialize hamburger menu functionality
function initializeHamburgerMenu() {
  console.log('Initializing hamburger menu functionality');
  
  // Get hamburger menu elements
  const hamburger = document.getElementById('hamburger');
  const sideMenu = document.getElementById('side-menu');
  
  // Add event listener to hamburger menu
  hamburger.addEventListener('click', function() {
    sideMenu.classList.toggle('active');
  });
  
  console.log('Hamburger menu functionality initialized');
}

// Function to toggle category display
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

// Function to update cart display
function updateCartDisplay() {
  const cartItemsContainer = document.getElementById('cart-items');
  const cartTotalPrice = document.getElementById('cart-total-price');
  const cartCount = document.getElementById('cart-count');
  
  if (!cartItemsContainer || !cartTotalPrice) return;
  
  cartItemsContainer.innerHTML = '';
  let total = 0;

  cartItems.forEach((item, index) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;

    const cartItemHTML = `
      <div class="cart-item">
        <img src="${item.imageUrl}" alt="${item.name}">
        <div class="cart-item-details">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">₱${item.price.toFixed(2)}</div>
          <div class="quantity-control">
            <button class="decrease-btn" data-index="${index}">-</button>
            <span>${item.quantity}</span>
            <button class="increase-btn" data-index="${index}">+</button>
          </div>
        </div>
        <button class="remove-btn" data-id="${item.id}">Remove</button>
      </div>
    `;
    cartItemsContainer.innerHTML += cartItemHTML;
  });

  cartTotalPrice.textContent = `₱${total.toFixed(2)}`;
  cartCount.textContent = cartItems.reduce((sum, item) => sum + item.quantity, 0);
}

// Function to handle checkout
function handleCheckout() {
  if (cartItems.length === 0) return;
  
  // Check if user is logged in
  if (!auth.currentUser) {
    alert('Please log in to checkout');
    window.location.href = '../LoginPage/UserLogin.html';
    return;
  }
  
  try {
    // Create order data
    const orderData = {
      items: [...cartItems],
      totalAmount: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
      status: 'pending',
      createdAt: new Date(),
      userId: auth.currentUser.uid
    };
    
    // Save order to Firestore
    db.collection('orders').add(orderData).then(() => {
      // Show success message
      alert('Order placed successfully!');
      
      // Clear cart in Firestore
      if (db) {
        db.collection('cart').doc(auth.currentUser.uid).set({
          items: [],
          updatedAt: new Date()
        });
      }
      
      // Clear cart locally
      cartItems = [];
      updateLocalStorage();
      updateCartCount();
      updateCartDisplay();
      
      // Reset all cart overlays
      const cartOverlays = document.querySelectorAll('.cart-overlay');
      cartOverlays.forEach(overlay => {
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
      });
      
      // Close cart panel
      const cartPanel = document.getElementById('cart-panel');
      if (cartPanel) cartPanel.classList.remove('open');
    }).catch(error => {
      console.error('Error creating order:', error);
      alert('An error occurred during checkout. Please try again.');
    });
  } catch (error) {
    console.error('Checkout error:', error);
    alert('An error occurred during checkout. Please try again.');
  }
}

// Function to update quantity
function updateQuantity(index, change) {
  const item = cartItems[index];
  const user = auth.currentUser;
  if (!user || !item) return;

  const newQuantity = item.quantity + change;
  if (newQuantity < 1) {
    // Remove item if quantity becomes 0
    removeFromCart(item.id);
    return;
  }

  // Update quantity in Firestore
  db.collection('cart').doc(user.uid).update({
    items: firebase.firestore.FieldValue.arrayUnion({
      id: item.id,
      name: item.name,
      price: item.price,
      imageUrl: item.imageUrl,
      quantity: newQuantity
    })
  }).then(() => {
    cartItems[index].quantity = newQuantity;
    updateLocalStorage();
    updateCartCount();
    updateCartDisplay();
  }).catch(error => {
    console.error('Error updating quantity:', error);
  });
}

// Function to add item to cart
function addToCart(item) {
  // Make sure all required data is present
  if (!item.id || !item.name || !item.price) {
    console.error('Invalid item data for cart:', item);
    return;
  }
  
  // Check if already in cart
  const existingItemIndex = cartItems.findIndex(cartItem => cartItem.id === item.id);
  if (existingItemIndex !== -1) {
    // Update quantity
    cartItems[existingItemIndex].quantity += item.quantity || 1;
  } else {
    // Add new item
    if (!item.quantity) item.quantity = 1;
    if (!item.category) item.category = 'uncategorized';
    cartItems.push(item);
  }
  
  // Show visual feedback
  const menuItem = document.querySelector(`.menu-item[data-id="${item.id}"]`);
  if (menuItem) {
    const cartOverlay = menuItem.querySelector('.cart-overlay');
    if (cartOverlay) {
      cartOverlay.style.visibility = 'visible';
      cartOverlay.style.opacity = '1';
    }
    
    // Animation
    menuItem.classList.add('added-to-cart');
    setTimeout(() => {
      menuItem.classList.remove('added-to-cart');
    }, 500);
  }
  
  // Update cart state
  updateLocalStorage();
  updateCartCount();
  
  // Add to Firestore if user is logged in
  if (auth && auth.currentUser && db) {
    db.collection('cart').doc(auth.currentUser.uid).set({
      items: cartItems,
      updatedAt: new Date()
    }).catch(error => {
      console.error('Error adding item to Firestore cart:', error);
    });
  }
  
  // Show cart panel temporarily
  const cartPanel = document.getElementById('cart-panel');
  if (cartPanel && !cartPanel.classList.contains('open')) {
    cartPanel.classList.add('open');
    setTimeout(() => {
      if (!cartPanel.matches(':hover')) {
        cartPanel.classList.remove('open');
      }
    }, 3000);
  }
  
  // Also update display if cart is open
  updateCartDisplay();
}

// Function to remove item from cart
function removeFromCart(itemId) {
  const itemIndex = cartItems.findIndex(item => item.id === itemId);
  if (itemIndex === -1) return;
  
  const removedItem = document.querySelector(`.menu-item[data-id="${itemId}"]`);
  if (removedItem) {
    const cartOverlay = removedItem.querySelector('.cart-overlay');
    if (cartOverlay) {
      cartOverlay.style.opacity = '0';
      setTimeout(() => {
        cartOverlay.style.visibility = 'hidden';
      }, 200);
    }
  }
  
  // Animation for removing item
  const cartItemElem = document.querySelector(`.cart-item[data-id="${itemId}"]`);
  if (cartItemElem) {
    cartItemElem.classList.add('removing');
    setTimeout(() => {
      cartItems.splice(itemIndex, 1);
      updateLocalStorage();
      updateCartCount();
      updateCartDisplay();
    }, 300);
  } else {
    cartItems.splice(itemIndex, 1);
    updateLocalStorage();
    updateCartCount();
    updateCartDisplay();
  }
  
  // Remove from Firestore if user is logged in
  if (auth && auth.currentUser && db) {
    db.collection('cart').doc(auth.currentUser.uid).update({
      [`items`]: firebase.firestore.FieldValue.arrayRemove(cartItems[itemIndex])
    }).catch(error => {
      console.error('Error removing item from Firestore cart:', error);
    });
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

// Function to show item details modal
window.showDirectItemModal = function(item) {
  const modal = document.getElementById('item-details-modal');
  const modalName = document.getElementById('modal-item-name');
  const modalPrice = document.getElementById('modal-item-price');
  const modalDescription = document.getElementById('modal-item-description');
  const modalImage = document.getElementById('modal-item-image');
  const modalQuantity = document.getElementById('modal-item-quantity');
  const modalCategory = document.getElementById('modal-item-category');
  
  // Get item details
  const name = item.getAttribute('data-name');
  const price = item.getAttribute('data-price');
  const description = item.getAttribute('data-description');
  const image = item.getAttribute('data-image');
  const category = item.getAttribute('data-category');
  
  // Update modal content
  modalName.textContent = name;
  modalPrice.textContent = `₱${price}`;
  modalDescription.textContent = description;
  modalImage.src = image;
  modalCategory.textContent = category;
  modalQuantity.value = '1';
  
  // Store current item ID
  currentItemId = item.id;
  
  // Show modal
  modal.style.display = 'block';
  
  // Close modal when clicking outside
  window.onclick = function(event) {
    if (event.target === modal) {
      modal.style.display = 'none';
    }
  };
  
  // Close modal when clicking close button
  const closeBtn = document.getElementsByClassName('close')[0];
  closeBtn.onclick = function() {
    modal.style.display = 'none';
  };
};

// Function to initialize menu
function initializeMenu() {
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
  
  // Initialize menu items
  fetchMenuItems();
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  console.log('DOM loaded, initializing app...');
  
  // Initialize Firebase
  if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    
    // Check for user authentication
    auth.onAuthStateChanged(function(user) {
      if (user) {
        console.log('User is logged in:', user.uid);
        checkUserType(user.uid);
        fetchCartItems();
      } else {
        console.log('No user is logged in');
        hideVendorOptions();
      }
    });
    
    // Initialize menu items click handlers
    const menuItems = document.querySelectorAll('.menu-item');
    console.log('Found menu items:', menuItems.length);
    
    menuItems.forEach(function(item) {
      // Remove any existing click handlers
      item.onclick = null;
      
      // Add new click handler
      item.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        console.log('Menu item clicked:', this.getAttribute('data-name'));
        showDirectItemModal(this);
      });
      
      // Add hover effects
      item.addEventListener('mouseenter', function() {
        const cartHover = this.querySelector('.cart-hover');
        if (cartHover) cartHover.style.opacity = '1';
      });
      
      item.addEventListener('mouseleave', function() {
        const cartHover = this.querySelector('.cart-hover');
        if (cartHover) cartHover.style.opacity = '0';
      });
      
      // Add visual feedback
      item.style.cursor = 'pointer';
    });
    
    // Initialize other components
    initializeMenu();
    initializeCartFunctionality();
    initializeDragScroll();
  }
});