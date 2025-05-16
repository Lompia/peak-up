// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Cart state
let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
let isCartOpen = false;

// Add user type check
const isVendor = false; // Set to false for customer view, true for vendor view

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

// Function to update user profile in sidemenu
async function updateUserProfile(user) {
  try {
    const userDoc = await getDoc(doc(db, "students", user.uid));
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      
      // Update profile image if available
      const userAvatar = document.querySelector('.user-avatar');
      if (userAvatar) {
        // Use user's profile picture if available, otherwise keep default
        if (userData.profilePicture) {
          userAvatar.src = userData.profilePicture;
        }
      }
      
      // Update user name
      const userName = document.querySelector('.user-name');
      if (userName) {
        userName.textContent = `${userData.personal?.givenName || ''} ${userData.personal?.familyName || ''}`.trim() || 'Student';
      }
      
      // Update user email
      const userEmail = document.querySelector('.user-email');
      if (userEmail) {
        userEmail.textContent = userData.account?.email || user.email || 'No email';
      }
    }
  } catch (error) {
    console.error("Error fetching user data:", error);
  }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  // Check authentication state
  onAuthStateChanged(auth, (user) => {
    if (user) {
      updateUserProfile(user);
    } else {
      // Redirect to login if not authenticated
      window.location.href = "CustomerLogin/UserLogin/UserLogin.html";
    }
  });

  // Get modal elements
  const signoutModal = document.getElementById('signout-modal');
  const cancelSignoutBtn = document.getElementById('cancel-signout');
  const confirmSignoutBtn = document.getElementById('confirm-signout');
  const signoutBtn = document.querySelector('.sign-out-button');
  const sideMenuSignoutBtn = document.getElementById('side-menu-signout');

  // Show modal when sign out button is clicked (either top or side menu)
  const showSignOutModal = (e) => {
    e.preventDefault();
    signoutModal.style.display = 'flex';
  };

  if (signoutBtn) signoutBtn.addEventListener('click', showSignOutModal);
  if (sideMenuSignoutBtn) sideMenuSignoutBtn.addEventListener('click', showSignOutModal);

  // Hide modal when cancel is clicked
  cancelSignoutBtn.addEventListener('click', () => {
    signoutModal.style.display = 'none';
  });

  // Handle sign out when confirm is clicked
  confirmSignoutBtn.addEventListener('click', async () => {
    try {
      await signOut(auth);
      window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
    } catch (error) {
      console.error('Error signing out:', error);
    }
  });

  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === signoutModal) {
      signoutModal.style.display = 'none';
    }
  });

  // Hide billing and sales for customers
  if (!isVendor) {
    const billingItem = document.querySelector('.dashboard-item[onclick*="Billing.html"]');
    const salesItem = document.querySelector('.dashboard-item[onclick*="Sales.html"]');
    if (billingItem) billingItem.style.display = 'none';
    if (salesItem) salesItem.style.display = 'none';
  }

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
    const hasScrollRight = categoryList.scrollWidth > categoryList.clientWidth;
    scrollButtons.forEach(button => {
      if (button.classList.contains('right')) {
        button.classList.toggle('visible', hasScrollRight);
      }
    });
  });
  
  // Initialize menu items
  initializeMenuItems();
  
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

// Initialize menu items
function initializeMenuItems() {
  const menuItems = document.querySelectorAll('.menu-item');
  menuItems.forEach(attachMenuItemListeners);
}

// Attach event listeners to a menu item
function attachMenuItemListeners(item) {
  item.addEventListener('click', (e) => {
    // Check if we're dragging before showing modal
    const menuList = item.closest('.menu-items');
    if (menuList && menuList.isDragging) {
      return;
    }

      const itemData = {
        id: item.dataset.id,
        name: item.dataset.name,
        price: parseFloat(item.dataset.price),
        category: item.dataset.category,
        image: item.querySelector('img').src
      };
    
    showItemDetailsModal(itemData);
  });
}

// Function to add new menu item
function addMenuItem(categoryId, itemData) {
  const categoryList = document.getElementById(`${categoryId}-list`);
  if (!categoryList) return;

  const menuItem = document.createElement('div');
  menuItem.className = 'menu-item';
  menuItem.dataset.id = itemData.id;
  menuItem.dataset.name = itemData.name;
  menuItem.dataset.price = itemData.price;
  menuItem.dataset.category = itemData.category;
  
  // Add description to itemDescriptions if provided
  if (itemData.description) {
    itemDescriptions[itemData.id] = itemData.description;
  }
  
  menuItem.innerHTML = `
    <img src="${itemData.image}" alt="${itemData.name}">
    <div class="cart-hover"><i class="fas fa-cart-plus"></i></div>
    <div class="cart-overlay"><i class="fas fa-check-circle"></i></div>
    <p>${itemData.name}</p>
  `;

  categoryList.appendChild(menuItem);
  attachMenuItemListeners(menuItem);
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
  currentItem = itemData;
  
  // Set modal content
  modalItemImage.src = itemData.image;
  modalItemName.textContent = itemData.name;
  modalItemPrice.textContent = itemData.price.toFixed(2);
  modalItemDescription.textContent = itemDescriptions[itemData.id] || 'A delicious addition to our menu.';
  itemQuantityInput.value = '1';
  
  // Show modal
  itemDetailsModal.classList.add('active');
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
          <button class="quantity-btn minus" data-item-id="${item.id}">
            <i class="fas fa-minus"></i>
          </button>
          <span>${item.quantity}</span>
          <button class="quantity-btn plus" data-item-id="${item.id}">
            <i class="fas fa-plus"></i>
          </button>
        </div>
      </div>
    `).join('');

    // Add event listeners to quantity buttons
    const minusButtons = cartItemsContainer.querySelectorAll('.quantity-btn.minus');
    const plusButtons = cartItemsContainer.querySelectorAll('.quantity-btn.plus');

    minusButtons.forEach(button => {
      button.addEventListener('click', () => {
        const itemId = button.dataset.itemId;
        removeFromCart(itemId);
      });
    });

    plusButtons.forEach(button => {
      button.addEventListener('click', () => {
        const itemId = button.dataset.itemId;
        const item = cartItems.find(item => item.id === itemId);
        if (item) {
          addToCart({
            id: item.id,
            name: item.name,
            price: item.price,
            category: item.category,
            image: item.image
          });
        }
      });
    });

    checkoutBtn.disabled = false;
  }
  
  // Update total price
  const totalPrice = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  cartTotalPrice.textContent = `₱${totalPrice.toFixed(2)}`;
  
  // Save to localStorage
  saveCartToStorage();
}

// Add item to cart
function addToCart(itemData) {
  const existingItemIndex = cartItems.findIndex(item => item.id === itemData.id);
  
  if (existingItemIndex !== -1) {
    // If item exists, increase quantity
    cartItems[existingItemIndex].quantity += 1;
  } else {
    // If item doesn't exist, add it with quantity 1
    cartItems.push({
      ...itemData,
      quantity: 1
    });
  }
  
  // Update cart display and save
  updateCartDisplay();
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
function handleCheckout() {
  if (cartItems.length > 0) {
    alert('Proceeding to checkout...');
    // Here you would typically redirect to a checkout page or process the order
    // For this demo, we'll just clear the cart
    cartItems = [];
    updateCartDisplay();
    toggleCart();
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