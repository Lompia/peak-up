// Cart state
let cartItems = [];
let isCartOpen = false;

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
const menuItems = document.querySelectorAll('.menu-item');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  // Add event listeners
  hamburger.addEventListener('click', toggleSideMenu);
  cartIcon.addEventListener('click', toggleCart);
  closeCart.addEventListener('click', toggleCart);
  checkoutBtn.addEventListener('click', handleCheckout);
  
  // Add event listeners to category toggles
  categoryToggles.forEach(toggle => {
    toggle.addEventListener('click', () => toggleCategory(toggle.id.split('-')[0]));
  });
  
  // Add event listeners to menu items
  menuItems.forEach(item => {
    item.addEventListener('click', () => {
      const itemData = {
        id: item.dataset.id,
        name: item.dataset.name,
        price: parseFloat(item.dataset.price),
        category: item.dataset.category,
        image: item.querySelector('img').src
      };
      addToCart(itemData);
    });
  });
  
  // Initialize cart
  updateCartDisplay();
});

// Toggle side menu
function toggleSideMenu() {
  document.body.classList.toggle('drawer-open');
}

// Toggle category display
function toggleCategory(category) {
  const categoryList = document.getElementById(`${category}-list`);
  if (categoryList) {
    if (categoryList.style.display === 'none' || categoryList.style.display === '') {
      categoryList.style.display = 'flex';
    } else {
      categoryList.style.display = 'none';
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

// Add item to cart
function addToCart(item) {
  const existingItemIndex = cartItems.findIndex(cartItem => cartItem.id === item.id);
  
  if (existingItemIndex !== -1) {
    // If item already exists, increase quantity
    cartItems[existingItemIndex].quantity += 1;
  } else {
    // Otherwise add new item with quantity 1
    cartItems.push({
      ...item,
      quantity: 1
    });
  }
  
  // Update cart display
  updateCartDisplay();
  
  // Show cart modal
  if (!isCartOpen) {
    toggleCart();
  }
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
    
    // Update cart display
    updateCartDisplay();
  }
}

// Update cart display
function updateCartDisplay() {
  // Update cart count
  const totalItems = cartItems.reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = totalItems;
  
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