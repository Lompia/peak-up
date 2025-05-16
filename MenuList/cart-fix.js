// cart-fix.js - Fixed cart functionality for MenuList

document.addEventListener('DOMContentLoaded', function() {
  // Cart state
  let cartItems = [];
  let isCartOpen = false;
  
  // Initialize cart
  initializeCart();
  
  function initializeCart() {
    // Get cart items from localStorage
    const savedCart = localStorage.getItem('cartItems');
    if (savedCart) {
      cartItems = JSON.parse(savedCart);
      updateCartCount();
    }
    
    // Set up cart toggle
    const cartIcon = document.getElementById('cart-icon');
    if (cartIcon) {
      cartIcon.addEventListener('click', toggleCart);
    }
    
    // Set up checkout button
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', handleCheckout);
    }
    
    // Close cart when clicking outside
    document.addEventListener('click', function(e) {
      const cartPanel = document.getElementById('cart-panel');
      const cartIcon = document.getElementById('cart-icon');
      
      if (cartPanel && isCartOpen && !cartPanel.contains(e.target) && !cartIcon.contains(e.target)) {
        toggleCart();
      }
    });
  }
  
  // Toggle cart panel
  function toggleCart() {
    const cartPanel = document.getElementById('cart-panel');
    if (!cartPanel) return;
    
    cartPanel.classList.toggle('open');
    isCartOpen = !isCartOpen;
    
    if (isCartOpen) {
      updateCartDisplay();
    }
  }
  
  // Update cart count badge
  function updateCartCount() {
    const cartCount = document.getElementById('cart-count');
    if (!cartCount) return;
    
    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    
    if (totalItems > 0) {
      cartCount.textContent = totalItems;
      cartCount.classList.add('visible');
    } else {
      cartCount.textContent = '0';
      cartCount.classList.remove('visible');
    }
  }
  
  // Update cart display
  function updateCartDisplay() {
    const cartItemsContainer = document.getElementById('cart-items');
    const cartTotalPrice = document.getElementById('cart-total-price');
    const checkoutBtn = document.getElementById('checkout-btn');
    
    if (!cartItemsContainer || !cartTotalPrice || !checkoutBtn) return;
    
    // Clear cart items container
    cartItemsContainer.innerHTML = '';
    
    if (cartItems.length === 0) {
      // Show empty cart message
      cartItemsContainer.innerHTML = `
        <div class="cart-empty">
          <i class="fas fa-shopping-cart"></i>
          <p>Your cart is empty</p>
        </div>
      `;
      cartTotalPrice.textContent = '₱0.00';
      checkoutBtn.disabled = true;
      return;
    }
    
    // Calculate total price
    let total = 0;
    
    // Add each cart item
    cartItems.forEach((item, index) => {
      const itemTotal = item.price * item.quantity;
      total += itemTotal;
      
      const cartItem = document.createElement('div');
      cartItem.className = 'cart-item';
      cartItem.setAttribute('data-id', item.id);
      
      cartItem.innerHTML = `
        <div class="cart-item-info">
          <h4 class="cart-item-name">${item.name}</h4>
          <p class="cart-item-price">₱${item.price.toFixed(2)}</p>
        </div>
        <div class="cart-item-controls">
          <div class="cart-item-quantity">
            <button class="quantity-btn" onclick="decreaseQuantity(${index})">-</button>
            <span class="quantity-value">${item.quantity}</span>
            <button class="quantity-btn" onclick="increaseQuantity(${index})">+</button>
          </div>
          <button class="remove-item" onclick="removeCartItem('${item.id}')">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      `;
      
      cartItemsContainer.appendChild(cartItem);
    });
    
    // Update total price
    cartTotalPrice.textContent = `₱${total.toFixed(2)}`;
    checkoutBtn.disabled = false;
  }
  
  // Increase item quantity
  window.increaseQuantity = function(index) {
    if (index >= 0 && index < cartItems.length) {
      cartItems[index].quantity += 1;
      updateLocalStorage();
      updateCartCount();
      updateCartDisplay();
    }
  };
  
  // Decrease item quantity
  window.decreaseQuantity = function(index) {
    if (index >= 0 && index < cartItems.length) {
      if (cartItems[index].quantity > 1) {
        cartItems[index].quantity -= 1;
        updateLocalStorage();
        updateCartCount();
        updateCartDisplay();
      }
    }
  };
  
  // Remove item from cart
  window.removeCartItem = function(itemId) {
    const index = cartItems.findIndex(item => item.id === itemId);
    if (index !== -1) {
      // Show removal animation
      const cartItemElem = document.querySelector(`.cart-item[data-id="${itemId}"]`);
      if (cartItemElem) {
        cartItemElem.classList.add('removing');
        setTimeout(() => {
          cartItems.splice(index, 1);
          updateLocalStorage();
          updateCartCount();
          updateCartDisplay();
        }, 300);
      } else {
        cartItems.splice(index, 1);
        updateLocalStorage();
        updateCartCount();
        updateCartDisplay();
      }
      
      // Update visual indicator on menu item
      const menuItem = document.querySelector(`.menu-item[data-id="${itemId}"]`);
      if (menuItem) {
        const cartOverlay = menuItem.querySelector('.cart-overlay');
        if (cartOverlay) {
          cartOverlay.style.opacity = '0';
          setTimeout(() => {
            cartOverlay.style.visibility = 'hidden';
          }, 200);
        }
      }
    }
  };
  
  // Update localStorage
  function updateLocalStorage() {
    localStorage.setItem('cartItems', JSON.stringify(cartItems));
  }
  
  // Handle checkout
  function handleCheckout() {
    if (cartItems.length === 0) return;
    
    // Check if logged in (using Firebase)
    const auth = firebase.auth && firebase.auth();
    if (auth && !auth.currentUser) {
      alert('Please log in to complete your purchase');
      window.location.href = '../LoginPage/UserLogin.html';
      return;
    }
    
    // Process order
    alert('Order placed successfully!');
    
    // Clear cart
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
    isCartOpen = false;
  }
  
  // Make functions globally available
  window.toggleCart = toggleCart;
  window.updateCartDisplay = updateCartDisplay;
  window.updateCartCount = updateCartCount;
  
  // Add to cart function - called from main.js
  window.addToCart = function(item) {
    if (!item || !item.id || !item.name || !item.price) {
      console.error('Invalid item data');
      return;
    }
    
    // Check if already in cart
    const existingItemIndex = cartItems.findIndex(cartItem => cartItem.id === item.id);
    
    if (existingItemIndex !== -1) {
      // Update quantity if already in cart
      cartItems[existingItemIndex].quantity += item.quantity || 1;
    } else {
      // Add new item with defaults if needed
      if (!item.quantity) item.quantity = 1;
      if (!item.category) item.category = 'uncategorized';
      cartItems.push(item);
    }
    
    // Show visual feedback
    const menuItem = document.querySelector(`.menu-item[data-id="${item.id}"]`);
    if (menuItem) {
      // Show cart overlay
      const cartOverlay = menuItem.querySelector('.cart-overlay');
      if (cartOverlay) {
        cartOverlay.style.visibility = 'visible';
        cartOverlay.style.opacity = '1';
      }
      
      // Add animation
      menuItem.classList.add('added-to-cart');
      setTimeout(() => {
        menuItem.classList.remove('added-to-cart');
      }, 500);
    }
    
    // Update cart data
    updateLocalStorage();
    updateCartCount();
    
    // Show cart panel temporarily
    const cartPanel = document.getElementById('cart-panel');
    if (cartPanel && !cartPanel.classList.contains('open')) {
      cartPanel.classList.add('open');
      isCartOpen = true;
      updateCartDisplay();
      
      // Auto-close after delay if not hovering
      setTimeout(() => {
        if (!cartPanel.matches(':hover')) {
          cartPanel.classList.remove('open');
          isCartOpen = false;
        }
      }, 3000);
    } else {
      updateCartDisplay();
    }
  };
});
