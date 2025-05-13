// Standalone fixes for menu and cart functionality
(function() {
  // Wait for DOM to be fully loaded
  document.addEventListener('DOMContentLoaded', function() {
    console.log('Standalone fixes loading...');
    
    // Fix hamburger menu - force direct click handler
    var hamburger = document.getElementById('hamburger');
    if (hamburger) {
      console.log('Applying hamburger fix');
      // Remove any existing event listeners by cloning and replacing
      var newHamburger = hamburger.cloneNode(true);
      hamburger.parentNode.replaceChild(newHamburger, hamburger);
      
      // Add new event listener
      newHamburger.addEventListener('click', function(e) {
        console.log('Hamburger clicked from standalone fix');
        document.body.classList.toggle('drawer-open');
        e.stopPropagation();
      });
      
      // Make it visually clickable
      newHamburger.style.cursor = 'pointer';
    }
    
    // Fix cart icon - force direct click handler
    var cartIcon = document.getElementById('cart-icon');
    if (cartIcon) {
      console.log('Applying cart icon fix');
      // Remove any existing event listeners by cloning and replacing
      var newCartIcon = cartIcon.cloneNode(true);
      cartIcon.parentNode.replaceChild(newCartIcon, cartIcon);
      
      // Add new event listener
      newCartIcon.addEventListener('click', function(e) {
        console.log('Cart icon clicked from standalone fix');
        toggleCartPanel();
        e.stopPropagation();
      });
      
      // Make it visually clickable
      newCartIcon.style.cursor = 'pointer';
    }
    
    // Fix close cart button
    var closeCart = document.getElementById('close-cart');
    if (closeCart) {
      console.log('Applying close cart fix');
      closeCart.addEventListener('click', function(e) {
        console.log('Close cart clicked from standalone fix');
        toggleCartPanel(false);
        e.stopPropagation();
      });
    }
    
    // Initialize cart display
    updateCartDisplay();
    
    console.log('Standalone fixes applied successfully');
  });
  
  // Function to toggle cart panel
  function toggleCartPanel(forcedState) {
    var cartPanel = document.getElementById('cart-panel');
    if (!cartPanel) return;
    
    if (typeof forcedState === 'boolean') {
      // Use forced state if provided
      if (forcedState) {
        cartPanel.classList.add('active');
      } else {
        cartPanel.classList.remove('active');
      }
    } else {
      // Toggle current state
      cartPanel.classList.toggle('active');
    }
    
    // Update cart display when opening
    if (cartPanel.classList.contains('active')) {
      updateCartDisplay();
    }
    
    console.log('Cart panel state updated');
  }
  
  // Update cart display
  function updateCartDisplay() {
    // Get cart items from local storage
    var cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
    var cartItemsContainer = document.getElementById('cart-items');
    var cartSubtotal = document.getElementById('cart-subtotal');
    var cartCount = document.getElementById('cart-count');
    
    if (!cartItemsContainer || !cartSubtotal || !cartCount) return;
    
    // Update cart count
    var totalCount = 0;
    cartItems.forEach(function(item) {
      totalCount += (item.quantity || 1);
    });
    
    cartCount.textContent = totalCount;
    cartCount.classList.toggle('visible', totalCount > 0);
    
    // Clear cart items container
    cartItemsContainer.innerHTML = '';
    
    // Calculate subtotal and populate cart items
    var subtotal = 0;
    
    if (cartItems.length === 0) {
      // Show empty cart message
      cartItemsContainer.innerHTML = 
        '<div class="cart-empty">' +
          '<i class="fas fa-shopping-cart"></i>' +
          '<p>Your cart is empty</p>' +
        '</div>';
    } else {
      // Add each item to the cart
      cartItems.forEach(function(item, index) {
        var price = parseFloat(item.price) || 0;
        var quantity = parseInt(item.quantity) || 1;
        var itemTotal = price * quantity;
        subtotal += itemTotal;
        
        var cartItemElement = document.createElement('div');
        cartItemElement.className = 'cart-item';
        cartItemElement.innerHTML = 
          '<img src="' + (item.image || '../images/placeholder.jpg') + '" alt="' + item.name + '">' +
          '<div class="cart-item-details">' +
            '<div class="cart-item-name">' + item.name + '</div>' +
            '<div class="cart-item-price">₱' + price.toFixed(2) + '</div>' +
            '<div class="cart-item-quantity">' +
              '<button class="quantity-btn" onclick="decreaseQuantity(' + index + ')">' +
                '<i class="fas fa-minus"></i>' +
              '</button>' +
              '<span>' + quantity + '</span>' +
              '<button class="quantity-btn" onclick="increaseQuantity(' + index + ')">' +
                '<i class="fas fa-plus"></i>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<button class="remove-btn" onclick="removeCartItem(' + index + ')">' +
            '<i class="fas fa-trash"></i>' +
          '</button>';
        
        cartItemsContainer.appendChild(cartItemElement);
      });
    }
    
    // Update subtotal
    cartSubtotal.textContent = '₱' + subtotal.toFixed(2);
    
    console.log('Cart display updated. Items:', cartItems.length, 'Subtotal:', subtotal);
  }
  
  // Expose necessary functions to global scope
  window.toggleCartPanel = toggleCartPanel;
  window.updateCartDisplay = updateCartDisplay;
  
  // Functions for cart item quantity management
  window.increaseQuantity = function(index) {
    var cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
    if (cartItems[index]) {
      cartItems[index].quantity = (cartItems[index].quantity || 1) + 1;
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCartDisplay();
    }
  };
  
  window.decreaseQuantity = function(index) {
    var cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
    if (cartItems[index] && cartItems[index].quantity > 1) {
      cartItems[index].quantity--;
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCartDisplay();
    } else if (cartItems[index] && cartItems[index].quantity <= 1) {
      removeCartItem(index);
    }
  };
  
  window.removeCartItem = function(index) {
    var cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
    cartItems.splice(index, 1);
    localStorage.setItem('cartItems', JSON.stringify(cartItems));
    updateCartDisplay();
  };
  
})();
