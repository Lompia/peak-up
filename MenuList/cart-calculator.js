// Cart Calculator - Computes the total price of all items in the cart
(function() {
  // Main calculation function
  function calculateCartTotals() {
    console.log('Calculating cart totals...');
    
    // Get cart items from localStorage
    const cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
    console.log('Cart items:', cartItems);
    
    // Calculate subtotal (sum of all items)
    const subtotal = cartItems.reduce((total, item) => {
      const itemPrice = parseFloat(item.price) || 0;
      const quantity = parseInt(item.quantity) || 0;
      return total + (itemPrice * quantity);
    }, 0);
    
    console.log('Cart subtotal: ₱' + subtotal.toFixed(2));
    
    // Update cart display
    updateCartDisplay(cartItems, subtotal);
    
    return subtotal;
  }
  
  // Update cart display with items and totals
  function updateCartDisplay(cartItems, subtotal) {
    // Find cart items container
    const cartItemsContainer = document.getElementById('cart-items');
    if (!cartItemsContainer) {
      console.error('Cart items container not found!');
      return;
    }
    
    // Find cart subtotal element
    const cartSubtotalElement = document.getElementById('cart-subtotal');
    const cartTotalPriceElement = document.getElementById('cart-total-price');
    
    // Update the cart items display
    if (cartItems.length === 0) {
      // Empty cart message
      cartItemsContainer.innerHTML = `
        <div class="cart-empty">
          <i class="fas fa-shopping-cart"></i>
          <p>Your cart is empty</p>
        </div>
      `;
      
      // Disable checkout button
      const checkoutBtn = document.getElementById('checkout-btn');
      if (checkoutBtn) {
        checkoutBtn.disabled = true;
      }
    } else {
      // Generate cart items HTML
      cartItemsContainer.innerHTML = cartItems.map(item => `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.name}">
          <div class="cart-item-details">
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-price">₱${parseFloat(item.price).toFixed(2)}</div>
          </div>
          <div class="cart-item-quantity">
            <button class="quantity-btn decrease-btn" data-id="${item.id}">
              <i class="fas fa-minus"></i>
            </button>
            <span>${item.quantity}</span>
            <button class="quantity-btn increase-btn" data-id="${item.id}">
              <i class="fas fa-plus"></i>
            </button>
          </div>
        </div>
      `).join('');
      
      // Enable checkout button
      const checkoutBtn = document.getElementById('checkout-btn');
      if (checkoutBtn) {
        checkoutBtn.disabled = false;
      }
      
      // Add event listeners to the quantity buttons
      attachCartButtonListeners();
    }
    
    // Update subtotal display
    if (cartSubtotalElement) {
      cartSubtotalElement.textContent = '₱' + subtotal.toFixed(2);
    }
    
    // Update total price display if it exists
    if (cartTotalPriceElement) {
      cartTotalPriceElement.textContent = '₱' + subtotal.toFixed(2);
    }
    
    // Update cart count badge
    updateCartCountBadge(cartItems);
  }
  
  // Update the cart count badge in the top right
  function updateCartCountBadge(cartItems) {
    const cartCount = document.getElementById('cart-count');
    if (cartCount) {
      const totalItems = cartItems.reduce((total, item) => total + (parseInt(item.quantity) || 0), 0);
      cartCount.textContent = totalItems;
      cartCount.classList.toggle('visible', totalItems > 0);
    }
  }
  
  // Attach event listeners to cart item buttons
  function attachCartButtonListeners() {
    // Get cart items from localStorage
    const cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
    
    // Add event listeners to decrease buttons
    const decreaseButtons = document.querySelectorAll('.decrease-btn');
    decreaseButtons.forEach(button => {
      button.addEventListener('click', function() {
        const itemId = this.getAttribute('data-id');
        decreaseItemQuantity(itemId);
      });
    });
    
    // Add event listeners to increase buttons
    const increaseButtons = document.querySelectorAll('.increase-btn');
    increaseButtons.forEach(button => {
      button.addEventListener('click', function() {
        const itemId = this.getAttribute('data-id');
        increaseItemQuantity(itemId);
      });
    });
  }
  
  // Decrease item quantity
  function decreaseItemQuantity(itemId) {
    // Get cart items from localStorage
    let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
    
    // Find the item in the cart
    const itemIndex = cartItems.findIndex(item => item.id === itemId);
    if (itemIndex !== -1) {
      if (cartItems[itemIndex].quantity > 1) {
        // Reduce quantity by 1
        cartItems[itemIndex].quantity -= 1;
      } else {
        // Remove item from cart if quantity would become 0
        cartItems.splice(itemIndex, 1);
      }
      
      // Save updated cart to localStorage
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      
      // Recalculate and update display
      calculateCartTotals();
    }
  }
  
  // Increase item quantity
  function increaseItemQuantity(itemId) {
    // Get cart items from localStorage
    let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
    
    // Find the item in the cart
    const itemIndex = cartItems.findIndex(item => item.id === itemId);
    if (itemIndex !== -1) {
      // Increase quantity by 1
      cartItems[itemIndex].quantity += 1;
      
      // Save updated cart to localStorage
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      
      // Recalculate and update display
      calculateCartTotals();
    }
  }
  
  // Function to handle cart toggling
  function setupCartToggle() {
    const cartIcon = document.getElementById('cart-icon');
    const cartPanel = document.getElementById('cart-panel');
    const cartModal = document.getElementById('cart-modal');
    const closeButtons = document.querySelectorAll('#close-cart');
    
    // Cart icon click handler
    if (cartIcon) {
      cartIcon.addEventListener('click', function() {
        // Calculate totals when opening cart
        calculateCartTotals();
        
        // Toggle cart panel or modal
        if (cartPanel) {
          cartPanel.classList.toggle('active');
        } else if (cartModal) {
          cartModal.classList.toggle('active');
        }
      });
    }
    
    // Close buttons
    closeButtons.forEach(button => {
      button.addEventListener('click', function() {
        if (cartPanel) {
          cartPanel.classList.remove('active');
        } else if (cartModal) {
          cartModal.classList.remove('active');
        }
      });
    });
  }
  
  // Run when DOM is loaded
  function initialize() {
    console.log('Initializing cart calculator...');
    
    // Initial calculation
    calculateCartTotals();
    
    // Set up cart toggle functionality
    setupCartToggle();
    
    // Set up checkout button
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', function() {
        const cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
        if (cartItems.length === 0) {
          alert('Your cart is empty.');
          return;
        }
        
        // Handle checkout
        const subtotal = calculateCartTotals();
        alert(`Proceeding to checkout! Total: ₱${subtotal.toFixed(2)}`);
        
        // Normally this would navigate to a checkout page
        // window.location.href = 'checkout.html';
      });
    }
    
    console.log('Cart calculator initialized successfully!');
  }
  
  // Run when the page loads
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }
  
  // Also run when cart is updated by other scripts
  window.recalculateCart = calculateCartTotals;
  window.updateCartDisplay = function() { calculateCartTotals(); };
})();
