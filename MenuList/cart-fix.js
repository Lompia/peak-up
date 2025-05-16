// cart-fix.js - Standalone cart functionality script
let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
let isCartOpen = false;

// Initialize cart functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  initializeCartFunctionality();
  updateCartDisplay();
});

// Function to update localStorage
function updateLocalStorage() {
  localStorage.setItem('cartItems', JSON.stringify(cartItems));
}

// Function to toggle cart panel visibility
function toggleCart() {
  console.log('Toggle cart called');
  const cartPanel = document.getElementById('cart-panel');
  
  if (!cartPanel) {
    console.error('Cart panel not found');
    return;
  }
  
  isCartOpen = !isCartOpen;
  
  if (isCartOpen) {
    cartPanel.classList.add('open');
  } else {
    cartPanel.classList.remove('open');
  }
  
  updateCartDisplay();
}

// Function to add item to cart from modal
function addToCartFromModal() {
  const modalName = document.getElementById('modal-item-name');
  const modalPrice = document.getElementById('modal-item-price');
  const modalQuantity = document.getElementById('modal-item-quantity');
  const modalCategory = document.getElementById('modal-item-category');
  const modalImage = document.getElementById('modal-item-image');
  const modal = document.getElementById('item-details-modal');
  
  if (!modalName || !modalPrice || !modalQuantity || !modalCategory || !modalImage) {
    console.error('Modal elements not found');
    return;
  }
  
  const name = modalName.textContent;
  const priceText = modalPrice.textContent;
  const price = parseInt(priceText.replace('₱', ''));
  const quantity = parseInt(modalQuantity.value);
  const category = modalCategory.textContent;
  const image = modalImage.src;
  
  if (isNaN(price) || isNaN(quantity)) {
    console.error('Invalid price or quantity');
    return;
  }
  
  // Generate a unique ID if not already present
  const itemId = currentItemId || `${category}-${Date.now()}`;
  
  // Check if item already exists in cart
  const existingItemIndex = cartItems.findIndex(item => item.id === itemId);
  
  if (existingItemIndex !== -1) {
    // Update existing item
    cartItems[existingItemIndex].quantity += quantity;
  } else {
    // Add new item
    cartItems.push({
      id: itemId,
      name: name,
      price: price,
      quantity: quantity,
      category: category,
      image: image
    });
  }
  
  // Update localStorage and UI
  updateLocalStorage();
  updateCartDisplay();
  
  // Close modal
  if (modal) {
    modal.style.display = 'none';
  }
  
  // Show success notification
  showNotification(`Added ${quantity} ${name} to cart`);
}

// Function to increment quantity in modal
function incrementQuantity() {
  const quantityInput = document.getElementById('modal-item-quantity');
  if (quantityInput) {
    const currentValue = parseInt(quantityInput.value) || 0;
    quantityInput.value = currentValue + 1;
  }
}

// Function to decrement quantity in modal
function decrementQuantity() {
  const quantityInput = document.getElementById('modal-item-quantity');
  if (quantityInput) {
    const currentValue = parseInt(quantityInput.value) || 0;
    if (currentValue > 1) {
      quantityInput.value = currentValue - 1;
    }
  }
}

// Function to update cart display
function updateCartDisplay() {
  const cartItemsContainer = document.getElementById('cart-items');
  const cartTotal = document.getElementById('cart-total');
  const cartCount = document.getElementById('cart-count');
  const emptyCartMessage = document.getElementById('empty-cart-message');
  const checkoutButton = document.getElementById('checkout-button');
  
  if (!cartItemsContainer || !cartTotal || !cartCount) {
    console.error('Cart elements not found');
    return;
  }
  
  // Update cart count badge
  cartCount.textContent = cartItems.reduce((total, item) => total + item.quantity, 0);
  
  // Clear previous cart items
  cartItemsContainer.innerHTML = '';
  
  if (cartItems.length === 0) {
    // Show empty cart message
    if (emptyCartMessage) {
      emptyCartMessage.style.display = 'block';
    }
    if (checkoutButton) {
      checkoutButton.disabled = true;
    }
    if (cartTotal) {
      cartTotal.textContent = '₱0';
    }
    return;
  }
  
  // Hide empty cart message
  if (emptyCartMessage) {
    emptyCartMessage.style.display = 'none';
  }
  if (checkoutButton) {
    checkoutButton.disabled = false;
  }
  
  // Calculate total price
  const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  if (cartTotal) {
    cartTotal.textContent = `₱${total}`;
  }
  
  // Render cart items
  cartItems.forEach((item, index) => {
    const cartItemElement = document.createElement('div');
    cartItemElement.className = 'cart-item';
    cartItemElement.innerHTML = `
      <img src="${item.image}" alt="${item.name}">
      <div class="cart-item-details">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">₱${item.price}</div>
        <div class="cart-item-controls">
          <button class="quantity-btn minus" data-index="${index}">-</button>
          <span class="cart-item-quantity">${item.quantity}</span>
          <button class="quantity-btn plus" data-index="${index}">+</button>
          <button class="remove-btn" data-index="${index}"><i class="fas fa-trash"></i></button>
        </div>
      </div>
    `;
    
    cartItemsContainer.appendChild(cartItemElement);
  });
  
  // Add event listeners to cart item controls
  document.querySelectorAll('.cart-item .quantity-btn.minus').forEach(button => {
    button.addEventListener('click', function() {
      const index = parseInt(this.getAttribute('data-index'));
      updateQuantity(index, -1);
    });
  });
  
  document.querySelectorAll('.cart-item .quantity-btn.plus').forEach(button => {
    button.addEventListener('click', function() {
      const index = parseInt(this.getAttribute('data-index'));
      updateQuantity(index, 1);
    });
  });
  
  document.querySelectorAll('.cart-item .remove-btn').forEach(button => {
    button.addEventListener('click', function() {
      const index = parseInt(this.getAttribute('data-index'));
      removeFromCart(index);
    });
  });
}

// Function to update quantity
function updateQuantity(index, change) {
  if (index < 0 || index >= cartItems.length) {
    console.error('Invalid cart item index');
    return;
  }
  
  cartItems[index].quantity += change;
  
  if (cartItems[index].quantity <= 0) {
    // Remove item if quantity is 0 or less
    removeFromCart(index);
  } else {
    // Update localStorage and UI
    updateLocalStorage();
    updateCartDisplay();
  }
}

// Function to remove from cart
function removeFromCart(index) {
  if (index < 0 || index >= cartItems.length) {
    console.error('Invalid cart item index');
    return;
  }
  
  const removedItem = cartItems.splice(index, 1)[0];
  
  // Update localStorage and UI
  updateLocalStorage();
  updateCartDisplay();
  
  // Show notification
  showNotification(`Removed ${removedItem.name} from cart`);
}

// Function to initialize cart functionality
function initializeCartFunctionality() {
  // Set up cart toggle
  const cartIcon = document.getElementById('cart-icon');
  if (cartIcon) {
    cartIcon.addEventListener('click', toggleCart);
  }
  
  // Set up close button
  const closeCartBtn = document.getElementById('close-cart');
  if (closeCartBtn) {
    closeCartBtn.addEventListener('click', toggleCart);
  }
  
  // Set up checkout button
  const checkoutBtn = document.getElementById('checkout-button');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', handleCheckout);
  }
  
  // Set up modal buttons
  const addToCartBtn = document.getElementById('add-to-cart-btn');
  if (addToCartBtn) {
    addToCartBtn.addEventListener('click', addToCartFromModal);
  }
  
  const incrementBtn = document.getElementById('increment-btn');
  if (incrementBtn) {
    incrementBtn.addEventListener('click', incrementQuantity);
  }
  
  const decrementBtn = document.getElementById('decrement-btn');
  if (decrementBtn) {
    decrementBtn.addEventListener('click', decrementQuantity);
  }
  
  // Initialize cart display
  updateCartDisplay();
}

// Function to handle checkout
function handleCheckout() {
  if (cartItems.length === 0) {
    showNotification('Your cart is empty');
    return;
  }
  
  // Check if user is logged in
  const auth = firebase.auth();
  if (!auth.currentUser) {
    showNotification('Please log in to checkout');
    // Redirect to login page
    window.location.href = '../UserLogin/UserLogin.html';
    return;
  }
  
  // Create order in Firestore
  const db = firebase.firestore();
  const userId = auth.currentUser.uid;
  
  db.collection('orders').add({
    userId: userId,
    items: cartItems,
    totalAmount: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
    status: 'pending',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  })
  .then(function(docRef) {
    console.log('Order created with ID:', docRef.id);
    
    // Clear cart
    cartItems = [];
    updateLocalStorage();
    updateCartDisplay();
    
    // Show success notification
    showNotification('Order placed successfully!');
    
    // Redirect to orders page
    window.location.href = '../Orders.html';
  })
  .catch(function(error) {
    console.error('Error creating order:', error);
    showNotification('Error creating order. Please try again.');
  });
}

// Function to show notification
function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'notification';
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  // Show notification
  setTimeout(() => {
    notification.classList.add('show');
  }, 100);
  
  // Hide and remove after 3 seconds
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 300);
  }, 3000);
}

// Make functions globally available
window.toggleCart = toggleCart;
window.addToCartFromModal = addToCartFromModal;
window.incrementQuantity = incrementQuantity;
window.decrementQuantity = decrementQuantity;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.handleCheckout = handleCheckout;
