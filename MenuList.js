// Cart state
let cartItems = [];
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

// Initialize
document.addEventListener('DOMContentLoaded', () => {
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
    // Check if we're dragging before adding to cart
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
    addToCart(itemData);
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