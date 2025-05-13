// Complete cart functionality fix
document.addEventListener('DOMContentLoaded', function() {
  console.log('Cart complete fix loaded');
  
  // Global variables for cart functionality
  let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
  
  // Initialize cart on page load
  updateCartDisplay();
  
  // CART INTERACTION FUNCTIONS
  
  // Add item to cart
  window.addToCart = function(id, name, price, image, quantity) {
    console.log('Adding to cart:', name, 'quantity:', quantity, 'price:', price);
    
    if (!id || !name || !price) {
      console.error('Missing required item details');
      return;
    }
    
    // Ensure quantity is a valid number
    quantity = parseInt(quantity) || 1;
    price = parseFloat(price) || 0;
    
    // Check if item already exists in cart
    const existingItemIndex = cartItems.findIndex(item => item.id === id);
    
    if (existingItemIndex !== -1) {
      // Update quantity if item exists
      cartItems[existingItemIndex].quantity += quantity;
    } else {
      // Add new item if it doesn't exist
      cartItems.push({
        id: id,
        name: name,
        price: price,
        image: image || '../images/placeholder.jpg',
        quantity: quantity
      });
    }
    
    // Save to localStorage
    localStorage.setItem('cartItems', JSON.stringify(cartItems));
    
    // Update cart display
    updateCartDisplay();
    
    // Show confirmation
    showConfirmation(`${name} added to cart!`);
    
    return false; // Prevent default form submission
  };
  
  // Remove item from cart
  window.removeCartItem = function(index) {
    if (index >= 0 && index < cartItems.length) {
      cartItems.splice(index, 1);
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCartDisplay();
    }
  };
  
  // Increase item quantity
  window.increaseQuantity = function(index) {
    if (index >= 0 && index < cartItems.length) {
      cartItems[index].quantity++;
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCartDisplay();
    }
  };
  
  // Decrease item quantity
  window.decreaseQuantity = function(index) {
    if (index >= 0 && index < cartItems.length) {
      if (cartItems[index].quantity > 1) {
        cartItems[index].quantity--;
      } else {
        removeCartItem(index);
      }
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCartDisplay();
    }
  };
  
  // CART DISPLAY FUNCTIONS
  
  // Toggle cart visibility
  window.toggleCart = function() {
    const cartModal = document.getElementById('cart-modal');
    if (cartModal) {
      cartModal.classList.toggle('active');
      console.log('Cart toggled');
      
      if (cartModal.classList.contains('active')) {
        updateCartDisplay();
      }
    }
  };
  
  // Update cart display
  function updateCartDisplay() {
    // Update cart count
    const cartCount = document.getElementById('cart-count');
    if (cartCount) {
      let totalItems = 0;
      cartItems.forEach(item => {
        totalItems += item.quantity;
      });
      cartCount.textContent = totalItems;
      cartCount.classList.toggle('visible', totalItems > 0);
    }
    
    // Update cart items display
    const cartItemsContainer = document.querySelector('.cart-modal-body');
    if (!cartItemsContainer) {
      console.error('Cart items container not found');
      return;
    }
    
    cartItemsContainer.innerHTML = '';
    
    if (cartItems.length === 0) {
      // Empty cart display
      cartItemsContainer.innerHTML = `
        <div class="cart-empty" style="text-align:center; padding:30px 0;">
          <i class="fas fa-shopping-cart" style="font-size:40px; color:#ccc; margin-bottom:10px;"></i>
          <p>Your cart is empty</p>
        </div>
      `;
    } else {
      // Calculate subtotal
      let subtotal = 0;
      
      // Create cart items list
      cartItems.forEach((item, index) => {
        const itemPrice = parseFloat(item.price);
        const itemQuantity = parseInt(item.quantity);
        const itemTotal = itemPrice * itemQuantity;
        subtotal += itemTotal;
        
        // Create cart item element
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.style.display = 'flex';
        cartItem.style.borderBottom = '1px solid #eee';
        cartItem.style.padding = '10px 0';
        cartItem.style.margin = '5px 0';
        
        cartItem.innerHTML = `
          <img src="${item.image}" alt="${item.name}" style="width:60px; height:60px; object-fit:cover; border-radius:5px; margin-right:10px;">
          <div style="flex:1;">
            <div style="font-weight:bold;">${item.name}</div>
            <div style="color:#396C03;">₱${itemPrice.toFixed(2)}</div>
            <div style="display:flex; align-items:center; margin-top:5px;">
              <button onclick="decreaseQuantity(${index})" style="width:24px; height:24px; border-radius:50%; border:1px solid #ddd; background:white; cursor:pointer;">-</button>
              <span style="margin:0 8px;">${itemQuantity}</span>
              <button onclick="increaseQuantity(${index})" style="width:24px; height:24px; border-radius:50%; border:1px solid #ddd; background:white; cursor:pointer;">+</button>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; align-items:flex-end;">
            <span style="font-weight:bold;">₱${itemTotal.toFixed(2)}</span>
            <button onclick="removeCartItem(${index})" style="background:none; border:none; color:#ff6b6b; cursor:pointer; margin-top:10px;">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        `;
        
        cartItemsContainer.appendChild(cartItem);
      });
      
      // Update total price
      const totalPriceElement = document.getElementById('cart-total-price');
      if (totalPriceElement) {
        totalPriceElement.textContent = `₱${subtotal.toFixed(2)}`;
      }
    }
    
    console.log('Cart display updated with', cartItems.length, 'items');
  }
  
  // Show confirmation message
  function showConfirmation(message) {
    // Remove any existing confirmation
    const existingConfirmation = document.querySelector('.cart-confirmation');
    if (existingConfirmation) {
      existingConfirmation.remove();
    }
    
    // Create confirmation message
    const confirmation = document.createElement('div');
    confirmation.className = 'cart-confirmation';
    confirmation.textContent = message;
    confirmation.style.position = 'fixed';
    confirmation.style.bottom = '20px';
    confirmation.style.left = '50%';
    confirmation.style.transform = 'translateX(-50%)';
    confirmation.style.backgroundColor = '#396C03';
    confirmation.style.color = 'white';
    confirmation.style.padding = '10px 20px';
    confirmation.style.borderRadius = '5px';
    confirmation.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
    confirmation.style.zIndex = '9999';
    
    document.body.appendChild(confirmation);
    
    // Remove after 3 seconds
    setTimeout(() => {
      confirmation.style.opacity = '0';
      confirmation.style.transition = 'opacity 0.5s ease';
      
      setTimeout(() => {
        confirmation.remove();
      }, 500);
    }, 3000);
  }
  
  // INITIALIZE EVENT LISTENERS
  
  // Set up cart icon click handler
  const cartIcon = document.getElementById('cart-icon');
  if (cartIcon) {
    cartIcon.addEventListener('click', function() {
      toggleCart();
    });
    cartIcon.style.cursor = 'pointer';
  }
  
  // Set up close cart button
  const closeCart = document.getElementById('close-cart');
  if (closeCart) {
    closeCart.addEventListener('click', function() {
      const cartModal = document.getElementById('cart-modal');
      if (cartModal) {
        cartModal.classList.remove('active');
      }
    });
    closeCart.style.cursor = 'pointer';
  }
  
  // Set up checkout button
  const checkoutBtn = document.getElementById('checkout-btn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', function() {
      if (cartItems.length > 0) {
        alert('Proceeding to checkout with ' + cartItems.length + ' items.');
        window.location.href = '../checkout.html';
      } else {
        alert('Your cart is empty. Please add items before checking out.');
      }
    });
  }
  
  // PATCH FOR DIRECT MODAL FUNCTIONALITY
  
  // Update the direct modal functionality to use our cart functions
  const originalAddToCartHandler = window.addToCartFromModal;
  
  window.addToCartFromModal = function(itemId, itemName, itemPrice, itemImage, quantity) {
    // Call our own function
    window.addToCart(itemId, itemName, itemPrice, itemImage, quantity);
  };
  
  console.log('Cart complete fix successfully applied');
});
